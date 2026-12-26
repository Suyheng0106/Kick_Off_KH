import 'dart:async';

import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:kickoff_kh/core/storage/token_storage.dart';
import 'package:kickoff_kh/features/auth/data/auth_repository.dart';
import 'package:kickoff_kh/features/auth/domain/auth_models.dart';

class AuthController extends AsyncNotifier<AuthUser?> {
  @override
  FutureOr<AuthUser?> build() async {
    final tokenStorage = ref.read(tokenStorageProvider);
    final accessToken = await tokenStorage.getAccessToken();
    final refreshToken = await tokenStorage.getRefreshToken();

    if (accessToken == null && refreshToken == null) {
      return null;
    }

    try {
      // If accessToken expired, AuthInterceptor will automatically refresh it
      return await ref.read(authRepositoryProvider).getMe();
    } catch (_) {
      await tokenStorage.clearTokens();
      return null;
    }
  }

  Future<void> register({
    required String name,
    required String phone,
    required String password,
    required UserRole role,
  }) async {
    state = const AsyncLoading();
    state = await AsyncValue.guard(() async {
      final result = await ref
          .read(authRepositoryProvider)
          .register(name: name, phone: phone, password: password, role: role);
      await ref.read(tokenStorageProvider).saveTokens(
            accessToken: result.accessToken,
            refreshToken: result.refreshToken,
          );
      return result.user;
    });
  }

  Future<void> login({required String phone, required String password}) async {
    state = const AsyncLoading();
    state = await AsyncValue.guard(() async {
      final result = await ref
          .read(authRepositoryProvider)
          .login(phone: phone, password: password);
      await ref.read(tokenStorageProvider).saveTokens(
            accessToken: result.accessToken,
            refreshToken: result.refreshToken,
          );
      return result.user;
    });
  }

  Future<void> logout() async {
    await ref.read(tokenStorageProvider).clearTokens();
    state = const AsyncData(null);
  }
}

final authControllerProvider = AsyncNotifierProvider<AuthController, AuthUser?>(
  AuthController.new,
);
