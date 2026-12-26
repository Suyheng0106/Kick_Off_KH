/// Matches the `Role` enum in our NestJS/Prisma backend (`PLAYER` | `OWNER`).
enum UserRole {
  player,
  owner;

  /// Converts Dart enum to the uppercase string expected by the API.
  String get apiValue => switch (this) {
        UserRole.player => 'PLAYER',
        UserRole.owner => 'OWNER',
      };

  /// Parses API role strings safely into a compile-time-checked enum.
  static UserRole fromApi(String value) => switch (value.toUpperCase()) {
        'OWNER' => UserRole.owner,
        _ => UserRole.player,
      };
}

/// Immutable model representing the currently authenticated user.
class AuthUser {
  const AuthUser({
    required this.id,
    required this.name,
    required this.phone,
    required this.role,
  });

  final String id;
  final String name;
  final String phone;
  final UserRole role;

  factory AuthUser.fromJson(Map<String, dynamic> json) {
    return AuthUser(
      id: json['id'] as String,
      name: json['name'] as String,
      phone: json['phone'] as String,
      role: UserRole.fromApi(json['role'] as String),
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'name': name,
      'phone': phone,
      'role': role.apiValue,
    };
  }
}

/// Payload returned by both `POST /auth/register` and `POST /auth/login`.
class AuthResponse {
  const AuthResponse({
    required this.user,
    required this.accessToken,
    required this.refreshToken,
  });

  final AuthUser user;
  final String accessToken;
  final String refreshToken;

  factory AuthResponse.fromJson(Map<String, dynamic> json) {
    return AuthResponse(
      user: AuthUser.fromJson(json['user'] as Map<String, dynamic>),
      accessToken: json['accessToken'] as String,
      refreshToken: json['refreshToken'] as String,
    );
  }
}
