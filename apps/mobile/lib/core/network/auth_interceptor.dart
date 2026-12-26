import 'package:dio/dio.dart';
import 'package:kickoff_kh/core/network/api_endpoints.dart';
import 'package:kickoff_kh/core/storage/token_storage.dart';

class AuthInterceptor extends QueuedInterceptor {
  AuthInterceptor({
    required Dio dio,
    required TokenStorage tokenStorage,
  })  : _dio = dio,
        _tokenStorage = tokenStorage,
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

    if (statusCode != 401 ||
        alreadyRetried ||
        _isAuthRoute(requestOptions.path)) {
      return handler.next(err);
    }

    try {
      // If a previous queued request already refreshed the token, reuse it
      final failedHeader = requestOptions.headers['Authorization'];
      var newAccessToken = await _tokenStorage.getAccessToken();

      if (newAccessToken == null || 'Bearer $newAccessToken' == failedHeader) {
        final refreshToken = await _tokenStorage.getRefreshToken();
        if (refreshToken == null || refreshToken.isEmpty) {
          return handler.next(err);
        }

        // Use a separate Dio instance without AuthInterceptor to avoid loops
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

        await _tokenStorage.saveTokens(
          accessToken: newAccessToken,
          refreshToken: newRefreshToken,
        );
      }

      // Retry the original request with the fresh access token
      requestOptions.headers['Authorization'] = 'Bearer $newAccessToken';
      requestOptions.extra[_retriedKey] = true;

      final retryResponse = await _dio.fetch<dynamic>(requestOptions);
      return handler.resolve(retryResponse);
    } on DioException {
      // Refresh token expired or revoked: clear stored tokens
      await _tokenStorage.clearTokens();
      return handler.next(err);
    }
  }
}
