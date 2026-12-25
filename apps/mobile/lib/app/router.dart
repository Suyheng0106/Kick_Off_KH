import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:kickoff_kh/app/theme.dart';
import 'package:kickoff_kh/core/network/health_provider.dart';
import 'package:kickoff_kh/features/venues/presentation/district_filter_provider.dart';
import 'package:riverpod_annotation/riverpod_annotation.dart';

part 'router.g.dart';

class AppRoutes {
  static const venues = '/venues';
  static const login = '/login';
}

@Riverpod(keepAlive: true)
GoRouter appRouter(Ref ref) {
  return GoRouter(
    initialLocation: AppRoutes.venues,
    routes: [
      GoRoute(
        path: AppRoutes.venues,
        builder: (context, state) => const _VenuesPlaceholderScreen(),
      ),
      GoRoute(
        path: AppRoutes.login,
        builder: (context, state) => const _LoginPlaceholderScreen(),
      ),
    ],
  );
}

class _VenuesPlaceholderScreen extends ConsumerWidget {
  const _VenuesPlaceholderScreen();

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    // ref.watch() listens to state changes and rebuilds this widget (like Obx in GetX)
    final selectedDistrict = ref.watch(selectedDistrictProvider);
    final healthAsync = ref.watch(apiHealthProvider);

    return Scaffold(
      appBar: AppBar(
        title: const Text('KickOff KH'),
        actions: [
          TextButton(
            onPressed: () => context.go(AppRoutes.login),
            child: const Text('Login'),
          ),
        ],
      ),
      body: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Row(
              children: [
                Icon(Icons.sports_soccer, color: AppTheme.primaryGreen),
                SizedBox(width: 8),
                Text(
                  'Find a Pitch',
                  style: TextStyle(fontSize: 20, fontWeight: FontWeight.bold),
                ),
              ],
            ),
            const SizedBox(height: 12),
            Wrap(
              spacing: 8,
              children: [
                for (final district in kPhnomPenhDistricts)
                  ChoiceChip(
                    label: Text(district),
                    selected: selectedDistrict == district,
                    onSelected: (_) {
                      // ref.read() triggers an action inside callbacks (never use ref.watch in callbacks)
                      ref
                          .read(selectedDistrictProvider.notifier)
                          .select(district);
                    },
                  ),
              ],
            ),
            const SizedBox(height: 24),
            Text('Showing venues in: $selectedDistrict'),
            const SizedBox(height: 24),
            Card(
              child: ListTile(
                leading: const Icon(Icons.cloud_outlined),
                title: const Text('Backend API Status'),
                subtitle: healthAsync.when(
                  loading: () => const Text('Connecting to API...'),
                  error: (err, _) => Text('Offline: $err'),
                  data: (data) =>
                      Text('Connected (${data['service'] ?? 'ok'})'),
                ),
                trailing: IconButton(
                  icon: const Icon(Icons.refresh),
                  onPressed: () => ref.invalidate(apiHealthProvider),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _LoginPlaceholderScreen extends StatelessWidget {
  const _LoginPlaceholderScreen();

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Login')),
      body: Center(
        child: FilledButton(
          onPressed: () => context.go(AppRoutes.venues),
          child: const Text('Back to Venues'),
        ),
      ),
    );
  }
}
