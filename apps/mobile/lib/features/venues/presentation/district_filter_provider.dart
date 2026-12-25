import 'package:riverpod_annotation/riverpod_annotation.dart';

part 'district_filter_provider.g.dart';

const kPhnomPenhDistricts = ['All', 'Toul Kork', 'Sen Sok', 'BKK', 'Chroy Changvar'];

@riverpod
class SelectedDistrict extends _$SelectedDistrict {
  @override
  String build() => 'All';

  void select(String district) {
    state = district;
  }
}
