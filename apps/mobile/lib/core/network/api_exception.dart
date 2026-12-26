import 'package:dio/dio.dart';

class ApiException implements Exception {
  const ApiException(this.message, {this.statusCode});

  final String message;
  final int? statusCode;

  factory ApiException.fromDio(DioException error) {
    final statusCode = error.response?.statusCode;
    final data = error.response?.data;

    if (data is Map<String, dynamic>) {
      final rawMessage = data['message'];
      if (rawMessage is List && rawMessage.isNotEmpty) {
        return ApiException(
          rawMessage.first.toString(),
          statusCode: statusCode,
        );
      }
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
