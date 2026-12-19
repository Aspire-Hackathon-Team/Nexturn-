# NexTurn API Architecture (React.js + Vite)

This document describes NexTurn's centralized, scalable, Vite-compatible API and server-state architecture.

> **Backend Status:** NexTurn currently runs as a frontend-only React.js + Vite SPA with **no live backend server yet**. All endpoints below align 1:1 with existing client-side domain operations and are served by an in-process mock Axios adapter (backed by `storageService.js` + `seedData.js`) plus matching MSW v2 handlers until `VITE_API_URL` points to a real API server.

## 1. Repository Audit & Inventory

Before implementing this architecture:
- **Existing HTTP requests:** `0` (`fetch`, `axios`, `XMLHttpRequest` were not used anywhere).
- **Existing backend endpoints / OpenAPI spec:** None available.
- **Previous data persistence:** `localStorage` via `src/services/storageService.js`, `src/context/NexTurnContext.jsx`, and `src/context/AuthContext.jsx`.
- **Previous notifications:** Custom DOM toast queue in `src/context/ToastContext.jsx` (migrated to **Sonner**).
- **Build tool:** **Vite 8 + React 19 + TypeScript 7** (no Next.js).

## 2. Folder Structure

```text
src/
├── config/
│   └── env.ts                         # Zod-validated VITE_* environment config
├── lib/
│   ├── api/
│   │   ├── client.ts                  # Public & authenticated Axios clients + interceptors
│   │   ├── endpoints.ts               # Centralized typed endpoint registry
│   │   ├── errors.ts                  # Normalized ApiError + RHF field error mapper
│   │   ├── types.ts                   # Shared ApiResponse, PaginatedResponse, Upload types
│   │   ├── bootstrap.ts               # Startup wiring (auth handlers + mock/live adapter)
│   │   └── __tests__/
│   │       └── api-architecture.test.ts
│   └── query/
│       ├── queryKeys.ts               # Strongly typed query key factories + STALE_TIMES
│       ├── queryClient.ts             # QueryClient, retries, Retry-After, private cache wipe
│       └── QueryProvider.tsx          # React Query provider + dev-only lazy devtools
├── stores/
│   ├── uiStore.ts                     # Zustand pure client UI state
│   └── authStore.ts                   # Zustand in-memory tokens + persisted non-secret profile
├── features/
│   ├── auth/          (api/, hooks/, schemas/)
│   ├── businesses/    (api/, hooks/)
│   ├── services/      (api/, hooks/)
│   ├── staff/         (api/, hooks/)
│   ├── customers/     (api/, hooks/)
│   ├── appointments/  (api/, hooks/)
│   ├── queue/         (api/, hooks/)
│   ├── notifications/ (api/, hooks/)  # Optimistic read updates + rollback
│   ├── reviews/       (api/, hooks/)
│   ├── settings/      (api/, hooks/)
│   └── uploads/       (api/, hooks/)  # Progress, cancellation, size/type validation
├── mocks/
│   ├── routeHandlers.ts               # Pure REST dispatcher backed by storageService
│   ├── axiosMockAdapter.ts            # Reliable in-process adapter (iframe/offline safe)
│   ├── handlers.ts                    # MSW v2 http.* handlers wrapping routeHandlers
│   ├── server.ts                      # MSW Node server for tests
│   └── browser.ts                     # Optional MSW browser worker for dev
└── components/feedback/
    ├── OfflineBanner.tsx              # Network offline alert banner
    └── ApiFeedback.tsx                # LoadingState, PageLoader, RetryButton, ApiErrorBanner, UploadProgress
```

## 3. Environment Configuration (Vite Only)

Configured in `.env.example` and validated with Zod in `src/config/env.ts`:

| Variable | Purpose | Default |
|---|---|---|
| `VITE_APP_ENV` | `development` \| `staging` \| `production` \| `test` | `development` |
| `VITE_API_URL` | Backend REST base URL (e.g. `https://api.nexturn.pk/v1`) | `""` (`/api/v1` in mock) |
| `VITE_API_MODE` | `mock` \| `live` | `mock` when URL empty |
| `VITE_API_TIMEOUT_MS` | Axios timeout in milliseconds | `15000` |
| `VITE_API_WITH_CREDENTIALS` | Enable HttpOnly cookie auth + CSRF header | `false` |
| `VITE_CSRF_COOKIE_NAME` | CSRF cookie name | `XSRF-TOKEN` |
| `VITE_CSRF_HEADER_NAME` | CSRF header name | `X-XSRF-TOKEN` |
| `VITE_ENABLE_QUERY_DEVTOOLS` | Show TanStack Query Devtools in dev only | `true` in dev |
| `VITE_ENABLE_MSW_BROWSER` | Optional MSW Service Worker in dev | `false` |

> Never place private API keys, payment secrets, or database credentials in `VITE_*` variables.

## 4. Centralized Axios Clients & Interceptors

- `publicApiClient`: Public catalog, availability, live token tracking, and auth attempt routes. Never attaches bearer headers or runs refresh logic.
- `apiClient`: Authenticated routes.
  - Attaches `X-Request-Id`, `Authorization: Bearer <token>` (in-memory only), and CSRF header when `VITE_API_WITH_CREDENTIALS=true`.
  - Lets the browser generate multipart boundaries for `FormData` uploads.
  - Supports `AbortController` signal cancellation, upload progress (`apiUpload`), and blob downloads with progress (`apiDownload`).
  - Redacts all sensitive payloads/headers from development-only console warnings.

## 5. Authentication & Single-Flight Token Refresh Flow

1. Tokens are kept **in memory only** (`useAuthStore`) — never persisted to `localStorage`, never logged, and never included in query keys.
2. When an eligible authenticated request receives `401`:
   - Checks refresh eligibility (never intercepts login/register/refresh calls).
   - Starts a **single** refresh call to `POST /auth/refresh`.
   - Queues concurrent 401 requests behind that single refresh promise.
   - Replays **idempotent** (`GET`/`HEAD`/`OPTIONS` or explicit `allowAuthRetry: true`) requests once with the new token.
   - **Blocks automatic replay** of non-idempotent mutations (`POST` bookings, walk-ins, etc.).
   - If refresh fails: rejects queued requests, clears sessions, cancels pending private queries, clears private React Query caches, and emits one deduplicated session-expired toast.
3. Prefer **HttpOnly Secure cookies + CSRF** once your backend is connected (`VITE_API_WITH_CREDENTIALS=true`).

## 6. Error Handling Strategy

`src/lib/api/errors.ts` normalizes every failure into a typed `ApiError`:
- HTTP statuses covered: `400, 401, 403, 404, 405, 408, 409, 413, 422, 429, 500, 502, 503, 504`.
- Handles offline state, timeouts, request cancellations, malformed responses, and file size/type rejections.
- Sanitizes HTML/stack traces before showing messages to users.
- `mapValidationErrorsToForm(error, setError)` maps server validation errors directly onto React Hook Form fields.
- Cancelled requests never trigger error toasts.

## 7. Caching Strategy & Query Keys

All keys live in `src/lib/query/queryKeys.ts`. Feature `staleTime` defaults:
- Static config: `60 min`
- Businesses & Services: `5 min`
- User profile, Staff & Reviews: `2 min` (`profile`: `5 min`)
- Customers: `1 min`
- Appointments & Notifications: `30 sec`
- Availability slots: `15 sec`
- Live queue: `10 sec`
- Garbage collection (`gcTime`): `10 min`
- Retries: max `2` eligible transient failures with exponential backoff and `Retry-After` support; mutations never retry automatically.

## 8. Usage Examples

### GET Query Hook
```ts
const { data, isLoading, error } = useBusinesses({ city: 'Karachi', search: 'Shifa' });
```

### Mutation with Targeted Cache Invalidation
```ts
const createApt = useCreateAppointment();
await createApt.mutateAsync({
  businessId: 'biz_shifa_care',
  serviceId: 'srv_s_1',
  staffId: 'stf_s_1',
  customerName: 'Tehzeeb Fatima',
  customerPhone: '+92 300 4128901',
  date: '2026-12-20',
  time: '10:30',
});
```

### File Upload with Progress & Cancellation
```ts
const { upload, cancel, uploading, progress, error } = useFileUpload();
const result = await upload(selectedFile);
```

### Adding a New Feature Endpoint
1. Add the route definition in `src/lib/api/endpoints.ts`.
2. Add its key factory in `src/lib/query/queryKeys.ts`.
3. Create `src/features/<feature>/api/<feature>.api.ts` using `apiGet`/`apiPost`/`apiPatch`/`apiDelete`.
4. Add Zod schemas if applicable in `schemas/` and query/mutation hooks in `hooks/`.
5. Add matching handler in `src/mocks/routeHandlers.ts` until the live backend ships that route.

## 9. Migration Checklist

- [x] Vite-only Zod environment configuration (`.env.example` + `src/config/env.ts`)
- [x] Centralized public & authenticated Axios clients with single-flight 401 refresh
- [x] Normalized `ApiError` model + React Hook Form validation error mapper
- [x] TanStack React Query `QueryClient`, `QueryProvider`, dev-only devtools, typed key factories
- [x] Zustand stores (`uiStore` for pure UI state, `authStore` for in-memory tokens/session)
- [x] Sonner integrated into `ToastProvider` (backward-compatible `useToast()`)
- [x] Global `OfflineBanner` + reusable feedback components (`ApiFeedback.tsx`)
- [x] Mock Axios adapter + MSW v2 handlers/server/browser exports
- [x] Feature modules: `auth`, `businesses`, `services`, `staff`, `customers`, `appointments`, `queue`, `notifications` (optimistic read/rollback), `reviews`, `settings`, `uploads`
- [x] `AuthContext` & `NexTurnContext` migrated onto the single centralized API architecture
- [x] Booking, Admin Appointments, Walk-in Modal, and Admin Live Queue migrated to `await` async API mutations
- [ ] **Remaining backend integration work:** Connect `VITE_API_URL` and set `VITE_API_MODE="live"` once a live REST backend implements the endpoints in `src/lib/api/endpoints.ts`.

## 10. Running Tests

```bash
npx tsx --test src/lib/api/__tests__/api-architecture.test.ts
```

## 11. Missing Backend Endpoints Needed for Production

No server exists yet in this repository. To switch to live production mode, implement the contracts defined in `src/lib/api/endpoints.ts`:
- Auth & HttpOnly cookie refresh (`/auth/*`)
- Businesses, services, staff, and real-time slot availability
- Customers & appointments (online + walk-in unified queue)
- Queue transitions (`/queue/*`) and optional WebSocket/SSE live push
- SMS/WhatsApp provider webhooks (Pakistan `+92` local gateways, Twilio, or WhatsApp Business API)
- Signed cloud storage upload endpoints (`/uploads`, `/uploads/batch`)
