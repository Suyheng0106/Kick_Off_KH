import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:kickoff_kh/core/network/api_endpoints.dart';
import 'package:kickoff_kh/core/network/api_exception.dart';
import 'package:kickoff_kh/core/network/dio_client.dart';
import 'package:kickoff_kh/features/auth/domain/auth_models.dart';

/// Injects the shared Dio client into [AuthRepository].
final authRepositoryProvider = Provider<AuthRepository>((ref) {
  return AuthRepository(ref.watch(dioClientProvider));
});

/// Handles all authentication HTTP calls (`data` layer — no UI or state logic here).
class AuthRepository {
  AuthRepository(this._dio);

  final Dio _dio;

  /// Creates a new account and immediately returns user + JWT tokens.
  Future<AuthResponse> register({
    required String name,
    required String phone,
    required String password,
    required UserRole role,
  }) async {
    try {
      final response = await _dio.post<Map<String, dynamic>>(
        ApiEndpoints.register,
        data: {
          'name': name,
          'phone': phone,
          'password': password,
          'role': role.apiValue,
        },
      );
      return AuthResponse.fromJson(response.data!);
    } on DioException catch (e) {
      throw ApiException.fromDio(e);
    }
  }

  /// Signs in with phone + password and returns user + JWT tokens.
  Future<AuthResponse> login({
    required String phone,
    required String password,
  }) async {
    try {
      final response = await _dio.post<Map<String, dynamic>>(
        ApiEndpoints.login,
        data: {
          'phone': phone,
          'password': password,
        },
      );
      return AuthResponse.fromJson(response.data!);
    } on DioException catch (e) {
      throw ApiException.fromDio(e);
    }
  }

  /// Fetches the current user's profile using the stored Bearer token.
  Future<AuthUser> getMe() async {
    try {
      final response = await _dio.get<Map<String, dynamic>>(ApiEndpoints.me);
      return AuthUser.fromJson(response.data!);
    } on DioException catch (e) {
      throw ApiException.fromDio(e);
    }
  }
}
