import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:kickoff_kh/core/storage/token_storage.dart';
import 'package:kickoff_kh/features/auth/data/auth_repository.dart';
import 'package:kickoff_kh/features/auth/domain/auth_models.dart';
import 'package:kickoff_kh/features/auth/providers/auth_controller.dart';

class _InMemoryTokenStorage extends TokenStorage {
  String? _access;
  String? _refresh;

  @override
  Future<void> saveTokens({
    required String accessToken,
    required String refreshToken,
  }) async {
    _access = accessToken;
    _refresh = refreshToken;
  }

  @override
  Future<String?> getAccessToken() async => _access;

  @override
  Future<String?> getRefreshToken() async => _refresh;

  @override
  Future<void> clearTokens() async {
    _access = null;
    _refresh = null;
  }
}

class _FakeAuthRepository implements AuthRepository {
  static const sampleUser = AuthUser(
    id: 'user-1',
    name: 'Dara Chan',
    phone: '098765432',
    role: UserRole.player,
  );

  @override
  Future<AuthResponse> login({
    required String phone,
    required String password,
  }) async {
    return const AuthResponse(
      user: sampleUser,
      accessToken: 'access-123',
      refreshToken: 'refresh-456',
    );
  }

  @override
  Future<AuthResponse> register({
    required String name,
    required String phone,
    required String password,
    required UserRole role,
  }) async {
    return AuthResponse(
      user: AuthUser(id: 'user-2', name: name, phone: phone, role: role),
      accessToken: 'access-new',
      refreshToken: 'refresh-new',
    );
  }

  @override
  Future<AuthUser> getMe() async => sampleUser;
}

void main() {
  test('AuthController login saves tokens and logout clears them', () async {
    final fakeStorage = _InMemoryTokenStorage();
    final container = ProviderContainer(
      overrides: [
        tokenStorageProvider.overrideWithValue(fakeStorage),
        authRepositoryProvider.overrideWithValue(_FakeAuthRepository()),
      ],
    );
    addTearDown(container.dispose);

    // Starts logged out when no tokens are stored
    final initialUser = await container.read(authControllerProvider.future);
    expect(initialUser, isNull);

    // Login stores both tokens and sets current user
    await container
        .read(authControllerProvider.notifier)
        .login(phone: '098765432', password: 'password123');

    expect(container.read(authControllerProvider).value?.phone, '098765432');
    expect(await fakeStorage.getAccessToken(), 'access-123');
    expect(await fakeStorage.getRefreshToken(), 'refresh-456');

    // Logout clears stored tokens and resets user to null
    await container.read(authControllerProvider.notifier).logout();
    expect(container.read(authControllerProvider).value, isNull);
    expect(await fakeStorage.getAccessToken(), isNull);
    expect(await fakeStorage.getRefreshToken(), isNull);
  });

  test('AuthController restores user on startup when tokens exist', () async {
    final fakeStorage = _InMemoryTokenStorage();
    await fakeStorage.saveTokens(
      accessToken: 'saved-access',
      refreshToken: 'saved-refresh',
    );

    final container = ProviderContainer(
      overrides: [
        tokenStorageProvider.overrideWithValue(fakeStorage),
        authRepositoryProvider.overrideWithValue(_FakeAuthRepository()),
      ],
    );
    addTearDown(container.dispose);

    final restoredUser = await container.read(authControllerProvider.future);
    expect(restoredUser?.name, 'Dara Chan');
  });
}
