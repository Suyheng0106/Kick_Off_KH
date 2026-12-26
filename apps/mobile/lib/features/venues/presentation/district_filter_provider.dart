import 'package:flutter_riverpod/flutter_riverpod.dart';

const kPhnomPenhDistricts = ['All', 'Toul Kork', 'Sen Sok', 'BKK', 'Chroy Changvar'];

class SelectedDistrictNotifier extends Notifier<String> {
  @override
  String build() => 'All';

  void select(String district) {
    state = district;
  }
}

final selectedDistrictProvider =
    NotifierProvider.autoDispose<SelectedDistrictNotifier, String>(
      SelectedDistrictNotifier.new,
    );
