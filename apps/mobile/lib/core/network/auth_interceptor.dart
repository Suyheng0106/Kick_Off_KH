import 'package:dio/dio.dart';
import 'package:kickoff_kh/core/network/api_endpoints.dart';
import 'package:kickoff_kh/core/storage/token_storage.dart';

/// Automatically handles JWT auth on every Dio request:
/// 1. Attaches `Authorization: Bearer <accessToken>` before sending.
/// 2. Catches 401 errors, refreshes the token once, and retries the request.
///
/// Extends [QueuedInterceptor] so parallel 401s wait in line instead of
/// calling `/auth/refresh` multiple times at once.
class AuthInterceptor extends QueuedInterceptor {
  AuthInterceptor({
    required Dio dio,
    required TokenStorage tokenStorage,
  })  : _dio = dio,
        _tokenStorage = tokenStorage,
        // Plain Dio without AuthInterceptor so `/auth/refresh` never loops on 401
        _refreshDio = Dio(
          BaseOptions(
            baseUrl: dio.options.baseUrl,
            connectTimeout: dio.options.connectTimeout,
            receiveTimeout: dio.options.receiveTimeout,
            headers: dio.options.headers,
          ),
        );

  static const _retriedKey = '_auth_retried';

  final Dio _dio;
  final TokenStorage _tokenStorage;
  final Dio _refreshDio;

  bool _isAuthRoute(String path) {
    return path == ApiEndpoints.login ||
        path == ApiEndpoints.register ||
        path == ApiEndpoints.refresh;
  }

  @override
  Future<void> onRequest(
    RequestOptions options,
    RequestInterceptorHandler handler,
  ) async {
    // Attach access token to every protected request (skip login/register/refresh)
    if (!_isAuthRoute(options.path)) {
      final accessToken = await _tokenStorage.getAccessToken();
      if (accessToken != null && accessToken.isNotEmpty) {
        options.headers['Authorization'] = 'Bearer $accessToken';
      }
    }
    handler.next(options);
  }

  @override
  Future<void> onError(
    DioException err,
    ErrorInterceptorHandler handler,
  ) async {
    final statusCode = err.response?.statusCode;
    final requestOptions = err.requestOptions;
    final alreadyRetried = requestOptions.extra[_retriedKey] == true;

    // Only refresh on a first-time 401 from a non-auth route
    if (statusCode != 401 ||
        alreadyRetried ||
        _isAuthRoute(requestOptions.path)) {
      return handler.next(err);
    }

    try {
      // Check if an earlier queued request already saved a newer access token
      final failedHeader = requestOptions.headers['Authorization'];
      var newAccessToken = await _tokenStorage.getAccessToken();

      if (newAccessToken == null || 'Bearer $newAccessToken' == failedHeader) {
        final refreshToken = await _tokenStorage.getRefreshToken();
        if (refreshToken == null || refreshToken.isEmpty) {
          return handler.next(err);
        }

        // Exchange refresh token for a fresh token pair
        final refreshResponse = await _refreshDio.post<Map<String, dynamic>>(
          ApiEndpoints.refresh,
          data: {'refreshToken': refreshToken},
        );

        final data = refreshResponse.data;
        newAccessToken = data?['accessToken'] as String?;
        final newRefreshToken = data?['refreshToken'] as String?;

        if (newAccessToken == null || newRefreshToken == null) {
          await _tokenStorage.clearTokens();
          return handler.next(err);
        }

        // Save rotated tokens for future requests
        await _tokenStorage.saveTokens(
          accessToken: newAccessToken,
          refreshToken: newRefreshToken,
        );
      }

      // Put the fresh token on the failed request and retry it once
      requestOptions.headers['Authorization'] = 'Bearer $newAccessToken';
      requestOptions.extra[_retriedKey] = true;

      final retryResponse = await _dio.fetch<dynamic>(requestOptions);
      // Return the successful retry response so the caller never sees the 401
      return handler.resolve(retryResponse);
    } on DioException {
      // Refresh token is also expired/invalid: wipe local tokens so user logs in again
      await _tokenStorage.clearTokens();
      return handler.next(err);
    }
  }
}
