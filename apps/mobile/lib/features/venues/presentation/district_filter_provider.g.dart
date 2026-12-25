// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'district_filter_provider.dart';

// **************************************************************************
// RiverpodGenerator
// **************************************************************************

// GENERATED CODE - DO NOT MODIFY BY HAND
// ignore_for_file: type=lint, type=warning

@ProviderFor(SelectedDistrict)
final selectedDistrictProvider = SelectedDistrictProvider._();

final class SelectedDistrictProvider
    extends $NotifierProvider<SelectedDistrict, String> {
  SelectedDistrictProvider._()
    : super(
        from: null,
        argument: null,
        retry: null,
        name: r'selectedDistrictProvider',
        isAutoDispose: true,
        dependencies: null,
        $allTransitiveDependencies: null,
      );

  @override
  String debugGetCreateSourceHash() => _$selectedDistrictHash();

  @$internal
  @override
  SelectedDistrict create() => SelectedDistrict();

  /// {@macro riverpod.override_with_value}
  Override overrideWithValue(String value) {
    return $ProviderOverride(
      origin: this,
      providerOverride: $SyncValueProvider<String>(value),
    );
  }
}

String _$selectedDistrictHash() => r'eaa3dfbd36e8ade0fe4914e7fcb36641fe5072a4';

abstract class _$SelectedDistrict extends $Notifier<String> {
  String build();
  @$mustCallSuper
  @override
  void runBuild() {
    final ref = this.ref as $Ref<String, String>;
    final element =
        ref.element
            as $ClassProviderElement<
              AnyNotifier<String, String>,
              String,
              Object?,
              Object?
            >;
    element.handleCreate(ref, build);
  }
}
