# 📈 Learning Progress

Tick each step when done and write what you learned in your own words.

## Week 1: Setup & Foundations
- [x] 1.1 Monorepo structure + Git + `.gitignore`
- [x] 1.2 PostgreSQL with Docker Compose
- [x] 1.3 Create NestJS app, understand modules / controllers / services
- [x] 1.4 Prisma setup + first schema (User) + migration
- [x] 1.5 Full schema (Venue, Pitch, Booking, Payment) + seed data
- [x] 1.6 Swagger docs
- [ ] 1.7 Create Flutter app + folder structure
- [ ] 1.8 Riverpod basics (compare with GetX) + go_router setup
- [ ] 1.9 Dio client connecting to the API

## Week 2: Authentication
- [ ] 2.1 Register endpoint (hash passwords with bcrypt)
- [ ] 2.2 Login + JWT access/refresh tokens
- [ ] 2.3 Guards: JwtAuthGuard + RolesGuard
- [ ] 2.4 Flutter login/register UI + AuthController (AsyncNotifier)
- [ ] 2.5 Secure token storage + Dio refresh interceptor
- [ ] 2.6 go_router auth + role redirect

## Week 3: Venues & Availability
- [ ] 3.1 Venues & pitches CRUD (owner)
- [ ] 3.2 Photo upload (Cloudinary)
- [ ] 3.3 Availability endpoint
- [ ] 3.4 Venue list + filter UI
- [ ] 3.5 Venue detail + slot picker UI

## Week 4: Booking & Payment ⭐
- [ ] 4.1 Booking endpoint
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
