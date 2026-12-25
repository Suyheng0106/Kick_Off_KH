import 'package:kickoff_kh/core/network/dio_client.dart';
import 'package:riverpod_annotation/riverpod_annotation.dart';

part 'health_provider.g.dart';

@riverpod
Future<Map<String, dynamic>> apiHealth(Ref ref) async {
  final dio = ref.watch(dioClientProvider);
  final response = await dio.get<Map<String, dynamic>>('/health');
  return response.data ?? const {};
}
