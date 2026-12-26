import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:kickoff_kh/core/network/api_endpoints.dart';
import 'package:kickoff_kh/core/network/dio_client.dart';

final apiHealthProvider = FutureProvider.autoDispose<Map<String, dynamic>>(
  (ref) async {
    final dio = ref.watch(dioClientProvider);
    final response = await dio.get<Map<String, dynamic>>(ApiEndpoints.health);
    return response.data ?? const {};
  },
);
