import 'dart:async';

import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:kickoff_kh/core/storage/token_storage.dart';
import 'package:kickoff_kh/features/auth/data/auth_repository.dart';
import 'package:kickoff_kh/features/auth/domain/auth_models.dart';

/// Holds global auth state (`AsyncValue<AuthUser?>`):
/// - `AsyncData(user)` -> logged in
/// - `AsyncData(null)` -> logged out
/// - `AsyncLoading()`  -> login/register/startup check in progress
/// - `AsyncError(...)` -> last auth action failed
class AuthController extends AsyncNotifier<AuthUser?> {
  @override
  FutureOr<AuthUser?> build() async {
    // On app startup, check if tokens were saved from a previous session
    final tokenStorage = ref.read(tokenStorageProvider);
    final accessToken = await tokenStorage.getAccessToken();
    final refreshToken = await tokenStorage.getRefreshToken();

    if (accessToken == null && refreshToken == null) {
      return null;
    }

    try {
      // Restore the user; if accessToken expired, AuthInterceptor refreshes it automatically
      return await ref.read(authRepositoryProvider).getMe();
    } catch (_) {
      // Session is no longer valid — wipe dead tokens and stay logged out
      await tokenStorage.clearTokens();
      return null;
    }
  }

  /// Registers a new account and immediately logs the user in (Flow A).
  Future<void> register({
    required String name,
    required String phone,
    required String password,
    required UserRole role,
  }) async {
    state = const AsyncLoading();
    // AsyncValue.guard catches ApiException and turns it into AsyncError automatically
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

  /// Logs in an existing user and persists their tokens securely.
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

  /// Clears saved tokens and resets auth state to logged out.
  Future<void> logout() async {
    await ref.read(tokenStorageProvider).clearTokens();
    state = const AsyncData(null);
  }
}

/// Global (non-autoDispose) provider so auth state persists across all screens.
final authControllerProvider = AsyncNotifierProvider<AuthController, AuthUser?>(
  AuthController.new,
);
