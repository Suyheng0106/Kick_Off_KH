class ApiEndpoints {
  ApiEndpoints._();

  static const String health = '/health';

  // Auth
  static const String register = '/auth/register';
  static const String login = '/auth/login';
  static const String refresh = '/auth/refresh';
  static const String me = '/me';

  // Venues & Pitches
  static const String venues = '/venues';
  static String venueById(String id) => '/venues/$id';
  static String pitchAvailability(String pitchId) =>
      '/pitches/$pitchId/availability';

  // Bookings & Payments
  static const String bookings = '/bookings';
  static const String myBookings = '/bookings/me';
  static String cancelBooking(String id) => '/bookings/$id/cancel';
  static String paymentStatus(String id) => '/payments/$id/status';
  static String mockPay(String id) => '/payments/$id/mock-pay';
}
