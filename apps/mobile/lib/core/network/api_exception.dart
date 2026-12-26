import 'package:dio/dio.dart';

/// Clean, UI-friendly exception mapped from raw [DioException] errors.
class ApiException implements Exception {
  const ApiException(this.message, {this.statusCode});

  final String message;
  final int? statusCode;

  /// Extracts NestJS error messages (`{ "message": "..." }` or validation lists)
  /// and turns network timeouts into readable messages for SnackBars/UI.
  factory ApiException.fromDio(DioException error) {
    final statusCode = error.response?.statusCode;
    final data = error.response?.data;

    if (data is Map<String, dynamic>) {
      final rawMessage = data['message'];
      // ValidationPipe returns a List of strings for 400 validation errors
      if (rawMessage is List && rawMessage.isNotEmpty) {
        return ApiException(
          rawMessage.first.toString(),
          statusCode: statusCode,
        );
      }
      // Single error message (e.g. 401 Invalid phone or password, 409 Conflict)
      if (rawMessage is String && rawMessage.isNotEmpty) {
        return ApiException(rawMessage, statusCode: statusCode);
      }
    }

    if (error.type == DioExceptionType.connectionTimeout ||
        error.type == DioExceptionType.receiveTimeout ||
        error.type == DioExceptionType.connectionError) {
      return const ApiException(
        'Cannot reach server. Please check your connection.',
      );
    }

    return ApiException(
      'Something went wrong. Please try again.',
      statusCode: statusCode,
    );
  }

  @override
  String toString() => message;
}
