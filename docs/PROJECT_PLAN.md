# ⚽ KickOff KH: Pitch Booking App (Core Version)

> Cambodian players find and book football/futsal pitches and pay a deposit. Pitch owners manage their bookings. No phone calls, no paper notebooks.

**CV line:**
*"Built and deployed a full-stack pitch booking app for the Cambodian market (Flutter + Riverpod, NestJS, PostgreSQL) with role-based auth, database-level double-booking prevention, and a KHQR-style deposit payment flow."*

**Stack:** Flutter + Riverpod · NestJS + Prisma · PostgreSQL · Docker
**Timeline:** about 6 weeks part-time

---

## 1. Scope

### ✅ Core (build this)
**Player**
- Register / login (JWT, access + refresh token)
- Venue list with district filter (Toul Kork, Sen Sok, BKK…) and search
- Venue detail: photos, pitches (5v5 / 7v7), price per hour
- **Slot picker:** pick a date, see free and booked hourly slots
- Book a slot, which holds it for **10 minutes** while paying
- **Deposit payment (mock mode):** QR code + countdown + auto-confirm
- My bookings (upcoming / past) + cancel

**Owner**
- Create a venue + pitches, upload photos
- Set opening hours + one price per hour per pitch
- Today's / selected day's bookings
- Mark a booking **Completed / No-show**

**Quality (non-negotiable)**
- Loading / empty / error states
- Backend unit + e2e tests for booking conflicts; Flutter tests for controllers
- Deployed API + Swagger docs, release APK, README, demo video

### 🚀 Upgrades (only after core is deployed, in this order)
1. Telegram bot notification to the owner (~1 day)
2. Real Bakong KHQR integration
3. Khmer 🇰🇭 localization
4. Map view
5. Real-time slot updates (WebSocket)
6. Peak / off-peak pricing, reviews, find players

---

## 2. Architecture

```mermaid
flowchart LR
    A["Flutter App (Player + Owner modes)"] -->|REST + JWT| API["NestJS API"]
    API --> DB[("PostgreSQL")]
    API --> IMG["Cloudinary (photos)"]
    CRON["Cron job: expire unpaid holds"] --> DB
    API -.->|later| KHQR["Bakong KHQR"]
    API -.->|later| TG["Telegram Bot"]
```

| Layer | Tech |
|---|---|
| Mobile | Flutter, **Riverpod (codegen)**, go_router, dio, freezed, json_serializable, flutter_secure_storage, qr_flutter, cached_network_image |
| Backend | **NestJS**, Prisma, class-validator, @nestjs/jwt + Passport, @nestjs/schedule, @nestjs/swagger |
| Database | PostgreSQL 16 + `btree_gist` extension |
| Storage | Cloudinary free tier |
| DevOps | Docker Compose (local), GitHub Actions (lint + test), Render / Railway (deploy) |

---

## 3. Database (Core)

```mermaid
erDiagram
    USER ||--o{ VENUE : owns
    USER ||--o{ BOOKING : makes
    VENUE ||--o{ PITCH : has
    VENUE ||--o{ VENUE_PHOTO : has
    PITCH ||--o{ BOOKING : for
    BOOKING ||--o| PAYMENT : has

    USER {
        uuid id PK
        string name
        string phone UK
        string password_hash
        enum role "PLAYER | OWNER"
        string refresh_token_hash
    }
    VENUE {
        uuid id PK
        uuid owner_id FK
        string name
        string address
        string district
        time open_time
        time close_time
    }
    VENUE_PHOTO {
        uuid id PK
        uuid venue_id FK
        string url
    }
    PITCH {
        uuid id PK
        uuid venue_id FK
        string name
        enum type "FIVE | SEVEN"
        decimal price_per_hour
        boolean is_active
    }
    BOOKING {
        uuid id PK
        uuid pitch_id FK
        uuid user_id FK
        timestamptz start_at
        timestamptz end_at
        decimal total_price
        decimal deposit_amount
        enum status "PENDING | CONFIRMED | CANCELLED | COMPLETED | NO_SHOW | EXPIRED"
        timestamptz hold_expires_at
    }
    PAYMENT {
        uuid id PK
        uuid booking_id FK
        decimal amount
        string qr_string
        enum status "PENDING | PAID | EXPIRED"
        timestamptz paid_at
    }
```

---

## 4. ⭐ Main Talking Point: No Double Booking

Two players tap "Book 7–8pm" at the same moment, and only one should succeed. The **database** enforces this, so it works even under race conditions:

```sql
CREATE EXTENSION IF NOT EXISTS btree_gist;

ALTER TABLE "Booking"
ADD CONSTRAINT no_overlapping_bookings
EXCLUDE USING gist (
  "pitchId" WITH =,
  tstzrange("startAt", "endAt", '[)') WITH &&
)
WHERE (status IN ('PENDING', 'CONFIRMED'));
```

- `[)`: 7–8pm and 8–9pm don't conflict
- `PENDING` blocks the slot, so it works as a 10-minute hold
- A cron job (`@nestjs/schedule`) runs every minute and sets expired holds to `EXPIRED`
- Prisma can't express this constraint, so add it through a **custom SQL migration**
- NestJS catches Postgres error `23P01` and returns **409 Conflict: "This slot was just booked"**
- Prove it with an **e2e test** that fires 10 parallel booking requests and asserts exactly 1 succeeds

```mermaid
stateDiagram-v2
    [*] --> PENDING: Book (hold 10 min)
    PENDING --> CONFIRMED: Deposit paid
    PENDING --> EXPIRED: Not paid in time
    PENDING --> CANCELLED: Player cancels
    CONFIRMED --> CANCELLED: Cancel before deadline
    CONFIRMED --> COMPLETED: Owner marks played
    CONFIRMED --> NO_SHOW: Owner marks no-show
```

---

## 5. Payment Flow (Mock Mode)

```mermaid
sequenceDiagram
    participant P as Flutter App
    participant API as NestJS
    P->>API: POST /bookings
    API->>API: Insert PENDING booking + PENDING payment
    API-->>P: bookingId, paymentId, qrString, holdExpiresAt
    P->>P: Show QR + countdown
    loop every 4s
        P->>API: GET /payments/:id/status
    end
    Note over API: Mock mode auto-marks PAID after ~10s<br/>(or via POST /payments/:id/mock-pay)
    API->>API: Payment PAID, booking CONFIRMED
    API-->>P: CONFIRMED
```

Use a `PaymentProvider` interface in NestJS with a `MockPaymentProvider` now. A `KhqrPaymentProvider` can plug in later without changing the booking code. This is a nice design point to mention.

---

## 6. API Endpoints (Core)

| Method | Endpoint | Role |
|---|---|---|
| POST | `/auth/register` · `/auth/login` · `/auth/refresh` | Public |
| GET | `/me` | Any |
| GET | `/venues?district=&q=` · `/venues/:id` | Public |
| GET | `/pitches/:id/availability?date=YYYY-MM-DD` | Public |
| POST | `/bookings` | Player |
| GET | `/bookings/me?scope=upcoming\|past` | Player |
| PATCH | `/bookings/:id/cancel` | Player |
| GET | `/payments/:id/status` · POST `/payments/:id/mock-pay` | Player |
| POST/PATCH | `/owner/venues` · `/owner/venues/:id` | Owner |
| POST | `/owner/venues/:id/photos` · `/owner/venues/:id/pitches` | Owner |
| PATCH | `/owner/pitches/:id` | Owner |
| GET | `/owner/bookings?date=` | Owner |
| PATCH | `/owner/bookings/:id/status` | Owner |

---

## 7. Project Structure

```
kickoff-kh/
├── apps/
│   ├── api/                     # NestJS
│   │   ├── prisma/              # schema.prisma, migrations/, seed.ts
│   │   └── src/
│   │       ├── common/          # JwtAuthGuard, RolesGuard, @Roles, @CurrentUser, filters
│   │       ├── prisma/
│   │       ├── auth/
│   │       ├── users/
│   │       ├── venues/
│   │       ├── pitches/         # availability logic
│   │       ├── bookings/        # 23P01 → 409
│   │       ├── payments/        # PaymentProvider + MockPaymentProvider
│   │       ├── uploads/         # Cloudinary
│   │       └── jobs/            # ExpireHoldsJob
│   └── mobile/                  # Flutter
│       └── lib/
│           ├── app/             # router.dart (auth + role redirect), theme.dart
│           ├── core/            # dio_client (token refresh interceptor), storage, errors, widgets
│           └── features/
│               ├── auth/        # data / domain / presentation
│               ├── venues/
│               ├── booking/     # slot picker
│               ├── payment/     # QR + countdown + polling
│               ├── my_bookings/
│               └── owner/       # venue mgmt, day bookings
├── docker-compose.yml
├── .github/workflows/ci.yml
└── README.md
```

### Riverpod examples
```dart
@riverpod
Future<List<Slot>> pitchAvailability(Ref ref, String pitchId, DateTime date) =>
    ref.watch(bookingRepositoryProvider).getAvailability(pitchId, date);

@riverpod
class BookingController extends _$BookingController {
  @override
  FutureOr<Booking?> build() => null;

  Future<void> book(String pitchId, Slot slot) async {
    state = const AsyncLoading();
    state = await AsyncValue.guard(
      () => ref.read(bookingRepositoryProvider).createBooking(pitchId, slot),
    );
    ref.invalidate(pitchAvailabilityProvider(pitchId, slot.date));
  }
}

@riverpod
Stream<PaymentStatus> paymentStatus(Ref ref, String paymentId) async* {
  final repo = ref.watch(paymentRepositoryProvider);
  while (true) {
    final status = await repo.getStatus(paymentId);
    yield status;
    if (status != PaymentStatus.pending) break;
    await Future.delayed(const Duration(seconds: 4));
  }
}
```

---

## 8. Roadmap (~6 weeks, part-time)

| Week | Backend (NestJS) | Mobile (Flutter) |
|---|---|---|
| **1** | Monorepo, Docker Postgres, Prisma schema + migrations + seed, Swagger | Project setup, theme, go_router, Dio client, folder structure |
| **2** | Auth (register/login/refresh), roles guard | Login/register, secure storage, auth + role redirect |
| **3** | Venues/pitches CRUD, photo upload, availability endpoint | Venue list + filter, venue detail, slot picker |
| **4** | Bookings + **exclusion constraint** + 409 handling, mock payment, expire-holds cron | Booking flow, payment screen (QR + countdown + polling), my bookings |
| **5** | Owner endpoints; unit + **concurrency e2e test**; CI | Owner mode; controller/repository tests; polish states |
| **6** | Deploy (Render/Railway + managed Postgres) | Release APK, screenshots, 2-min demo video, README |

---

## 9. Portfolio Checklist
- [ ] README: problem, screenshots/GIF, architecture + ERD, tech stack, `docker compose up` instructions, test accounts
- [ ] Live Swagger URL
- [ ] APK on GitHub Releases
- [ ] Demo video: player books, pays (mock), sees confirmation; owner sees the booking
- [ ] CI badge + tests
- [ ] Clean commits / PRs

### Interview talking points 🎯
1. **Double booking:** exclusion constraint + pending hold + expiry cron + concurrency test
2. **Riverpod vs GetX:** compile-safe, no BuildContext, easy provider overrides in tests, explicit dependencies
3. **Token handling:** Dio interceptor refreshes the access token and retries the request
4. **Payment design:** `PaymentProvider` interface, so mock and real KHQR are swappable
5. **Why NestJS:** modules + DI mirror the Flutter clean architecture; TypeScript ≈ Dart
