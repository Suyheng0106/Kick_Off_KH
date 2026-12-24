# 📈 Learning Progress

Tick each step when done and write what you learned in your own words.

## Week 1: Setup & Foundations
- [x] 1.1 Monorepo structure + Git + `.gitignore`
- [x] 1.2 PostgreSQL with Docker Compose
- [ ] 1.3 Create NestJS app, understand modules / controllers / services
- [ ] 1.4 Prisma setup + first schema (User) + migration
- [ ] 1.5 Full schema (Venue, Pitch, Booking, Payment) + seed data
- [ ] 1.6 Swagger docs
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
