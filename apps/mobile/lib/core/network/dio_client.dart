import 'package:dio/dio.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:kickoff_kh/core/network/auth_interceptor.dart';
import 'package:kickoff_kh/core/storage/token_storage.dart';

/// Picks the right API base URL for the current platform/environment:
/// - Production/staging: passed via `--dart-define=API_BASE_URL=...`
/// - Android emulator: `10.0.2.2` maps to the host machine's `localhost`
/// - iOS simulator / macOS / web: `localhost`
String resolveApiBaseUrl() {
  const fromEnv = String.fromEnvironment('API_BASE_URL');
  if (fromEnv.isNotEmpty) return fromEnv;

  if (!kIsWeb && defaultTargetPlatform == TargetPlatform.android) {
    return 'http://10.0.2.2:3000';
  }
  return 'http://localhost:3000';
}

/// Shared Dio HTTP client used by all repositories in the app.
final dioClientProvider = Provider<Dio>((ref) {
  final tokenStorage = ref.watch(tokenStorageProvider);

  final dio = Dio(
    BaseOptions(
      baseUrl: resolveApiBaseUrl(),
      connectTimeout: const Duration(seconds: 10),
      receiveTimeout: const Duration(seconds: 10),
      headers: const {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
    ),
  );

  // Automatically attaches JWT headers and refreshes expired tokens on 401
  dio.interceptors.add(
    AuthInterceptor(dio: dio, tokenStorage: tokenStorage),
  );

  // Only print request/response logs in debug builds (never leak tokens in release)
  if (kDebugMode) {
    dio.interceptors.add(
      LogInterceptor(
        requestBody: true,
        responseBody: true,
      ),
    );
  }

  return dio;
});
