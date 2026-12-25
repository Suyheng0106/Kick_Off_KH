import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:kickoff_kh/app/app.dart';
import 'package:kickoff_kh/core/network/health_provider.dart';
import 'package:kickoff_kh/features/venues/presentation/district_filter_provider.dart';

void main() {
  test('SelectedDistrict starts as All and updates cleanly', () {
    final container = ProviderContainer();
    addTearDown(container.dispose);

    expect(container.read(selectedDistrictProvider), 'All');

    container.read(selectedDistrictProvider.notifier).select('Toul Kork');
    expect(container.read(selectedDistrictProvider), 'Toul Kork');
  });

  testWidgets('KickOffApp renders district filter and mocked API health', (
    WidgetTester tester,
  ) async {
    await tester.pumpWidget(
      ProviderScope(
        overrides: [
          // Override network provider in tests so no real HTTP call is made
          apiHealthProvider.overrideWith(
            (ref) async => {'status': 'ok', 'service': 'kickoff-kh-api'},
          ),
        ],
        child: const KickOffApp(),
      ),
    );
    await tester.pumpAndSettle();

    expect(find.text('Showing venues in: All'), findsOneWidget);
    expect(find.text('Connected (kickoff-kh-api)'), findsOneWidget);

    await tester.tap(find.text('Sen Sok'));
    await tester.pump();

    expect(find.text('Showing venues in: Sen Sok'), findsOneWidget);
  });
}
