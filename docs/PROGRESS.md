# 📈 Learning Progress

Tick each step when done and write what you learned in your own words.

## Week 1: Setup & Foundations
- [x] 1.1 Monorepo structure + Git + `.gitignore`
- [x] 1.2 PostgreSQL with Docker Compose
- [x] 1.3 Create NestJS app, understand modules / controllers / services
- [x] 1.4 Prisma setup + first schema (User) + migration
- [x] 1.5 Full schema (Venue, Pitch, Booking, Payment) + seed data
- [x] 1.6 Swagger docs
- [x] 1.7 Create Flutter app + folder structure
- [x] 1.8 Riverpod basics (compare with GetX) + go_router setup
- [x] 1.9 Dio client connecting to the API

## Week 2: Authentication
- [x] 2.1 Register endpoint (hash passwords with bcrypt)
- [x] 2.2 Login + JWT access/refresh tokens
- [x] 2.3 Guards: JwtAuthGuard + RolesGuard
- [ ] 2.4 Flutter login/register UI + AuthController (AsyncNotifier) *(AuthModels, AuthRepository, AuthController done; UI screens paused until Figma is ready)*
- [x] 2.5 Secure token storage + Dio refresh interceptor
- [ ] 2.6 go_router auth + role redirect

## Week 3: Venues & Availability
- [x] 3.1 Venues & pitches CRUD (owner)
- [x] 3.2 Photo upload (Cloudinary)
- [x] 3.3 Availability endpoint
- [ ] 3.4 Venue list + filter UI
- [ ] 3.5 Venue detail + slot picker UI

## Week 4: Booking & Payment ⭐
- [x] 4.1 Booking endpoint
- [ ] 4.2 Exclusion constraint (custom SQL migration) + 409 handling
- [ ] 4.3 Mock payment provider
- [ ] 4.4 Expire-holds cron job
- [ ] 4.5 Booking flow UI
- [ ] 4.6 Payment screen (QR + countdown + polling StreamProvider)
- [ ] 4.7 My bookings + cancel

## Week 5: Owner Mode & Testing
- [ ] 5.1 Owner endpoints (day bookings, mark completed/no-show)
- [ ] 5.2 Owner mode UI
- [ ] 5.3 Backend unit tests + concurrency e2e test
- [ ] 5.4 Flutter tests (controllers, repositories)
- [ ] 5.5 GitHub Actions CI

## Week 6: Ship It 🚀
- [ ] 6.1 Deploy API + database
- [ ] 6.2 Release APK
- [ ] 6.3 README, screenshots, demo video

---

## 📝 What I Learned
<!-- The agent adds notes here after each step. Feel free to rewrite them in your own words. -->

### 1.1 Monorepo structure + Git + `.gitignore`
- A **monorepo** keeps both our backend (`apps/api`) and mobile app (`apps/mobile`) in one Git repository, making full-stack changes, CI, and portfolio browsing easier.
- Git only tracks **files**, not empty directories — empty `.gitkeep` placeholder files let us commit the folder layout before generating the NestJS and Flutter apps.
- A root `.gitignore` blocks OS junk (`.DS_Store`), generated build artifacts (`node_modules/`, `build/`), and secrets (`.env`) while keeping `.env.example` trackable via `!`.

### 1.2 PostgreSQL with Docker Compose
- **Docker Compose** defines infrastructure (our PostgreSQL 16 database) as code in `docker-compose.yml`, so anyone can spin up the exact same DB with `docker compose up -d`.
- A **named volume** (`postgres_data`) persists database files outside the container so data survives restarts or container rebuilds.
- A **healthcheck** (`pg_isready`) lets Docker verify Postgres is actually ready to accept connections, not just that the container started.

### 1.3 Create NestJS app (modules, controllers, services)
- NestJS organizes code into **Modules** (wiring boxes), **Controllers** (handle HTTP routes/requests/responses), and **Services** (business logic marked `@Injectable()`).
- **Dependency Injection (DI):** Instead of calling `new AppService()`, NestJS creates the service and passes it into the controller's constructor automatically — similar to `Get.put()` / `Get.find()` in GetX, but enforced via constructor parameters so testing is easy.
- Added a real `GET /health` endpoint so we can verify the API is alive (and connect Flutter to it in Step 1.9).

### 1.4 Prisma setup + first schema (User) + migration
- **Prisma** is a type-safe ORM: we define models in `prisma/schema.prisma`, generate SQL **migrations** (version-controlled database history), and get a generated TypeScript client (`@prisma/client`).
- Marking `PrismaModule` with `@Global()` lets any feature module inject `PrismaService` without importing `PrismaModule` repeatedly.
- `PrismaService` implements `OnModuleInit` / `OnModuleDestroy` so NestJS opens and closes the Postgres connection cleanly with the app lifecycle.

### 1.5 Full schema (Venue, Pitch, Booking, Payment) + seed data
- Modeled 1-to-many (`User -> Venue -> Pitch/VenuePhoto`, `Pitch -> Booking`) and 1-to-1 (`Booking -> Payment` via `@unique` on `bookingId`) relations plus indexes on hot query columns (`district`, `pitchId + startAt`, `status + holdExpiresAt`).
- Used `@db.Decimal(10, 2)` for money (exact decimal precision, no floating-point rounding bugs) and `@db.Timestamptz` for booking timestamps (required for Postgres `tstzrange` exclusion constraint in Week 4).
- Wrote an **idempotent** seed script (`prisma/seed.ts`) using `upsert` so running `npx prisma db seed` multiple times never creates duplicate rows.

### 1.6 Swagger docs
- **OpenAPI / Swagger** auto-generates interactive API documentation at `/docs` directly from NestJS controllers and decorators (`@ApiTags`, `@ApiOperation`, `@ApiOkResponse`).
- Calling `.addBearerAuth()` in `DocumentBuilder` adds an **Authorize** button to Swagger UI so we can test JWT-protected endpoints in the browser later.
- Keeping docs inside code means documentation stays in sync with real endpoints instead of going stale.

### 1.7 Create Flutter app + folder structure
- Organized `apps/mobile/lib/` using **feature-first clean architecture**: `app/` (root widget, theme, router), `core/` (shared networking, storage, errors, widgets), and `features/` (each feature split into `data/`, `domain/`, `presentation/`).
- Feature-first scales much better than layer-first (`models/`, `views/`, `controllers/` at root) because everything for one feature (e.g. `booking/`) lives together — just like NestJS modules on the backend.
- Replaced Flutter's default counter app with a clean `KickOffApp` shell and Material 3 `AppTheme`.

### 1.8 Riverpod basics (compare with GetX) + `go_router` setup
- Wrapped the app root in `ProviderScope` (holds all Riverpod provider state) and switched `KickOffApp` to `ConsumerWidget` + `MaterialApp.router`.
- Learned Riverpod vs GetX equivalents: `@riverpod` `Notifier` ≈ `GetxController`, `ConsumerWidget` + `ref.watch()` ≈ `Obx()`, `ref.read(provider.notifier)` ≈ `Get.find<Ctrl>()` inside callbacks, and `ProviderContainer` lets us unit-test controllers without widgets.
- Exposed `GoRouter` via `@Riverpod(keepAlive: true)` (`appRouterProvider`) so we can later add auth & role redirects cleanly in Step 2.6.

### 1.9 Dio client connecting to the API
- Created a shared `@Riverpod(keepAlive: true)` `dioClientProvider` with timeouts, JSON headers, debug logging, and platform-aware base URL (`10.0.2.2` on Android emulator, `localhost` on iOS simulator, or `--dart-define=API_BASE_URL=...` for production).
- Built an async `@riverpod` `apiHealth` provider calling `GET /health` and rendered its `loading` / `error` / `data` states cleanly with `AsyncValue.when(...)` and `ref.invalidate(...)` to retry.
- Used `ProviderScope(overrides: [...])` in tests to mock `apiHealthProvider` without making real HTTP calls.

### 2.1 Register endpoint (hash passwords with bcrypt)
- Enabled NestJS global `ValidationPipe` (`whitelist`, `forbidNonWhitelisted`, `transform`) with `class-validator` DTOs (`RegisterDto`) so invalid or extra fields are rejected automatically with `400 Bad Request`.
- Hashed passwords with `bcrypt.hash(password, 10)` (one-way salted hash — never store plaintext!) and used Prisma `select` so `passwordHash` is never returned in API responses.
- Handled duplicate phone numbers cleanly with HTTP `409 Conflict` (both via pre-check and catching Postgres unique error `P2002` for race conditions).

### 2.2 Login + JWT access/refresh tokens
- Built `POST /auth/login` and `POST /auth/refresh` (and updated `register` to immediately issue tokens) using `@nestjs/jwt` with **separate secrets** for short-lived `accessToken` (`15m`) and long-lived `refreshToken` (`7d`).
- Stored only a **hashed** refresh token (`SHA-256` -> `bcrypt`) in `User.refreshTokenHash` so even a DB leak can't forge sessions (and pre-hashing with SHA-256 avoids bcrypt's 72-byte truncation on long JWT strings!).
- Implemented **refresh token rotation**: every `/auth/refresh` call issues a brand-new token pair and overwrites `refreshTokenHash` in Postgres.

### 2.3 Guards: `JwtAuthGuard` + `RolesGuard`
- Configured Passport's `JwtStrategy` to read `Authorization: Bearer <token>`, verify the `JWT_ACCESS_SECRET` signature & expiration, and attach `{ id, phone, role }` to `request.user`.
- Built reusable `JwtAuthGuard` (returns `401 Unauthorized` if not logged in), `@Roles(...)` + `RolesGuard` (returns `403 Forbidden` if role doesn't match), and `@CurrentUser()` parameter decorator.
- Added protected `GET /me` endpoint with `@ApiBearerAuth()` so authenticated players/owners can fetch their profile (and test JWT auth right in Swagger UI!).

### 2.5 Secure token storage + Dio refresh interceptor
- Wrapped `flutter_secure_storage` in `TokenStorage` (stores JWTs in iOS Keychain / Android Keystore — never `SharedPreferences`!) so it's easy to mock in tests.
- Built `AuthInterceptor` extending Dio's `QueuedInterceptor`: attaches `Authorization: Bearer <token>`, catches `401`, refreshes once via a separate plain `Dio` instance (avoiding infinite loops and concurrent rotation races), saves rotated tokens, and retries the failed request transparently.
- Wired `AuthController` to persist tokens on `login`/`register`, clear them on `logout`, and auto-restore the user via `GET /me` on app startup.

### 3.1 Venues & pitches CRUD
- Built public endpoints (`GET /venues?district=&q=`, `GET /venues/:id`) with case-insensitive filtering and `include` for photos & active pitches, plus owner CRUD (`GET/POST/PATCH /owner/venues`, `POST /owner/venues/:venueId/pitches`, `PATCH /owner/pitches/:id`).
- Enforced **two layers of authorization**: `RolesGuard` (`@Roles(Role.OWNER)`) at the route level AND **resource ownership checks** (`venue.ownerId !== ownerId` -> `403 Forbidden`) in the service so one owner can never modify another owner's venue or pitch (prevents IDOR).
- Used `@nestjs/swagger`'s `PartialType(CreateVenueDto)` to reuse validation and Swagger decorators on PATCH DTOs without duplicating code.

### 3.2 Photo upload (Cloudinary)
- Created `UploadsModule` / `UploadsService` wrapping Cloudinary's `upload_stream`, streaming in-memory `Buffer`s straight to cloud storage (stateless — no local disk files lost on redeploy!).
- Added `POST /owner/venues/:id/photos` with `FileInterceptor` + `ParseFilePipe` (enforcing max 5 MB and `image/jpeg|png|webp` only) and Swagger `multipart/form-data` file picker.
- Checked venue ownership **before** uploading to Cloudinary so unauthorized callers can never waste cloud storage.

### 3.3 Availability endpoint
- Built public `GET /pitches/:id/availability?date=YYYY-MM-DD`, generating 1-hour slots in **Cambodia time (`UTC+7`)** from `venue.openTime` to `venue.closeTime` while returning standard UTC ISO timestamps (`startAt` / `endAt`) for booking.
- Used the half-open interval overlap check (`slotStart < booking.endAt && slotEnd > booking.startAt`) so back-to-back bookings (`18:00-19:00` and `19:00-20:00`) never conflict.
- Filtered active holds accurately (`status = CONFIRMED` OR `status = PENDING AND holdExpiresAt > now`) and marked elapsed slots as `PAST` so the slot picker is accurate to the second.

### 4.1 Booking endpoint
- Built `BookingsModule` (Player-only via class-level `@UseGuards(JwtAuthGuard, RolesGuard)` + `@Roles(Role.PLAYER)`): `POST /bookings`, `GET /bookings/me?scope=upcoming|past`, and `PATCH /bookings/:id/cancel`.
- Calculated `totalPrice`, 30% `depositAmount`, and 10-minute `holdExpiresAt` strictly **on the server** from `pitch.pricePerHour` (never trusting client prices) and validated whole-hour slots within Cambodia-time venue hours.
- Enforced booking ownership on cancel (`403`) plus a 2-hour cancellation deadline for `CONFIRMED` bookings (`400`).
