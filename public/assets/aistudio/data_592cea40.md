\# COMPLETE API ARCHITECTURE AND INTEGRATION  
   
Act as a Senior React Developer, Next.js Architect,  
TypeScript Engineer, and API Integration Specialist.  
   
Your responsibility is to analyze our entire existing  
application and implement a centralized, scalable,  
reusable, production-ready API architecture.  
   
The architecture must support the entire application,  
including all existing pages, components, dashboards,  
authentication flows, and user roles.  
   
Implement the changes directly in the existing codebase.  
   
Do not stop after providing recommendations or examples.  
   
\## 1. ANALYZE THE EXISTING PROJECT  
   
Before implementation, inspect:  
   
\- Complete project structure  
\- Existing API integrations  
\- Existing Axios and fetch requests  
\- Authentication mechanism  
\- Access and refresh token handling  
\- Existing API endpoints  
\- Request payloads  
\- Response structures  
\- Error response formats  
\- Environment variables  
\- Existing state management  
\- Existing caching implementation  
\- Existing forms and validation  
\- All application pages  
\- Existing backend documentation  
\- Swagger or OpenAPI specifications, if available  
   
Identify duplicated API requests, unnecessary network  
calls, inconsistent error handling, and architectural  
problems.  
   
Create an API-ARCHITECTURE.md document containing the  
existing API inventory and implementation checklist.  
   
Preserve all existing backend contracts.  
   
Do not invent endpoints, payloads, or response fields.  
   
\## 2. REQUIRED TECHNOLOGIES  
   
Use compatible versions of:  
   
\- Axios  
\- TanStack React Query  
\- TypeScript  
\- Zod  
\- React Hook Form  
\- Zustand where appropriate  
\- Sonner  
\- TanStack Query Devtools  
\- MSW for testing  
   
Reuse existing compatible dependencies.  
   
Avoid unnecessary libraries and duplicate solutions.  
   
\## 3. CENTRALIZED API CLIENT  
   
Create a centralized Axios client.  
   
Implement:  
   
\- Environment-based base URL  
\- Configurable request timeout  
\- Default request headers  
\- Authentication headers  
\- Request interceptors  
\- Response interceptors  
\- Request cancellation  
\- AbortController support  
\- Query parameter serialization  
\- JSON requests  
\- FormData requests  
\- File uploads  
\- File downloads  
\- Upload progress  
\- Download progress  
   
Support:  
   
\- GET  
\- POST  
\- PUT  
\- PATCH  
\- DELETE  
   
Create separate public and authenticated clients when  
required by the existing authentication architecture.  
   
Avoid creating Axios instances inside UI components.  
   
All API communication must use the centralized  
networking architecture.  
   
\## 4. ENVIRONMENT CONFIGURATION  
   
Centralize environment configuration.  
   
Support:  
   
\- Development  
\- Staging  
\- Production  
\- Testing  
   
Use environment variables compatible with the existing  
React or Next.js build system.  
   
For Next.js, use:  
   
NEXT_PUBLIC_API_URL=  
   
For Vite, use:  
   
VITE_API_URL=  
   
Use only the configuration appropriate for the project.  
   
Validate required environment variables using Zod.  
   
Create an updated .env.example file.  
   
Never expose private API keys, payment secrets,  
database credentials, or server-only credentials  
to the browser.  
   
\## 5. API ENDPOINT MANAGEMENT  
   
Create centralized, typed endpoint definitions grouped  
by feature.  
   
Example structure:  
   
\- AUTH_ENDPOINTS  
\- USER_ENDPOINTS  
\- LISTING_ENDPOINTS  
\- CATEGORY_ENDPOINTS  
\- BOOKING_ENDPOINTS  
\- PAYMENT_ENDPOINTS  
\- FAVORITE_ENDPOINTS  
\- NOTIFICATION_ENDPOINTS  
\- MESSAGE_ENDPOINTS  
\- DASHBOARD_ENDPOINTS  
\- ADMIN_ENDPOINTS  
\- AI_ENDPOINTS  
   
Support dynamic routes using typed functions.  
   
Avoid hardcoded endpoint strings inside components,  
hooks, and pages.  
   
Use the actual existing backend endpoints.  
   
\## 6. AUTHENTICATION AND TOKEN MANAGEMENT  
   
Implement centralized authentication handling compatible  
with the existing backend.  
   
Support existing functionality for:  
   
\- Login  
\- Registration  
\- Logout  
\- Access tokens  
\- Refresh tokens  
\- Session restoration  
\- Session expiration  
\- Protected API requests  
\- Public API requests  
\- Role-based access  
   
When an authenticated request receives an eligible  
401 response:  
   
1\. Check whether token refresh is supported.  
2\. Start a single refresh request.  
3\. Queue concurrent requests waiting for refresh.  
4\. Update the authenticated session.  
5\. Retry eligible original requests once.  
6\. Reject waiting requests if refresh fails.  
7\. Clear the expired session safely.  
8\. Redirect to login where appropriate.  
   
Prevent:  
   
\- Infinite refresh loops  
\- Multiple simultaneous refresh requests  
\- Intercepting the refresh request recursively  
\- Automatic retries of invalid login attempts  
\- Duplicate logout notifications  
\- Sensitive token logging  
\- Cross-user cache leakage  
   
Prefer secure HttpOnly cookie-based authentication  
when supported by the backend.  
   
Preserve existing compatible authentication contracts.  
   
Handle CSRF protection when required.  
   
Do not automatically replay payment or other  
non-idempotent requests unless safe replay is guaranteed  
by the backend.  
   
\## 7. CENTRALIZED ERROR HANDLING  
   
Create a normalized, strongly typed ApiError model.  
   
Support:  
   
\- HTTP status  
\- Error message  
\- Error code  
\- Validation errors  
\- Request identifier  
\- Network failure  
\- Timeout  
\- Cancellation  
\- Retry information  
   
Handle:  
   
400 - Bad Request  
401 - Unauthorized  
403 - Forbidden  
404 - Not Found  
405 - Method Not Allowed  
408 - Request Timeout  
409 - Conflict  
413 - Payload Too Large  
422 - Validation Error  
429 - Too Many Requests  
500 - Internal Server Error  
502 - Bad Gateway  
503 - Service Unavailable  
504 - Gateway Timeout  
   
Also handle:  
   
\- Internet connection loss  
\- Invalid response format  
\- Unexpected server responses  
\- Request cancellation  
\- Session expiration  
\- File upload failures  
   
Display meaningful, user-friendly messages.  
   
Map backend validation errors to individual form fields.  
   
Do not display raw backend stack traces or sensitive  
technical information to users.  
   
Avoid duplicate toast notifications.  
   
Cancelled requests should not generate error toasts.  
   
\## 8. TANSTACK REACT QUERY CONFIGURATION  
   
Create a centralized QueryClient and QueryProvider.  
   
Implement:  
   
\- Global query configuration  
\- Global mutation configuration  
\- Query caching  
\- Background synchronization  
\- Request deduplication  
\- Automatic cache invalidation  
\- Conditional queries  
\- Dependent queries  
\- Parallel queries  
\- Prefetching  
\- Infinite queries  
\- Pagination  
\- Optimistic updates  
\- Mutation rollback  
\- Request cancellation  
   
Use initial defaults such as:  
   
staleTime: 60 seconds  
gcTime: 10 minutes  
retry: maximum 2 eligible retries  
   
Adjust caching according to each feature.  
   
Only retry appropriate transient failures.  
   
Do not automatically retry:  
   
\- Validation failures  
\- Authentication failures  
\- Permission failures  
\- Most other client errors  
\- Cancelled requests  
\- Payment submissions  
\- Non-idempotent mutations  
   
Respect Retry-After when provided.  
   
Use exponential backoff for eligible retries.  
   
Configure window-focus and reconnect refetching  
according to feature requirements.  
   
Enable React Query Devtools only in development.  
   
\## 9. CENTRALIZED QUERY KEYS  
   
Create strongly typed query key factories.  
   
Example:  
   
authKeys  
userKeys  
listingKeys  
categoryKeys  
bookingKeys  
paymentKeys  
favoriteKeys  
notificationKeys  
messageKeys  
dashboardKeys  
   
Each feature should support appropriate keys for:  
   
\- All records  
\- Lists  
\- Filtered lists  
\- Details  
\- Individual IDs  
\- Pagination  
\- Search  
\- Statistics  
\- User-specific data  
   
Include every parameter affecting the returned data  
inside the query key.  
   
Never include authentication tokens or secrets in  
query keys.  
   
Avoid random string query keys throughout components.  
   
\## 10. FEATURE-BASED API ARCHITECTURE  
   
Organize each feature independently.  
   
Example:  
   
features/listings/  
  api/  
    listing.api.ts  
  hooks/  
    useListings.ts  
    useListingDetails.ts  
    useCreateListing.ts  
    useUpdateListing.ts  
    useDeleteListing.ts  
    useInfiniteListings.ts  
  schemas/  
    listing.schema.ts  
  types/  
    listing.types.ts  
  queries/  
    listing.keys.ts  
    listing.options.ts  
   
Follow the same architecture for all existing features.  
   
Separate responsibilities clearly.  
   
API service:  
Handles HTTP communication.  
   
Query hook:  
Handles server state and caching.  
   
Mutation hook:  
Handles data modifications and cache synchronization.  
   
Schema:  
Handles runtime validation.  
   
Types:  
Handles TypeScript contracts.  
   
Component:  
Handles presentation and user interaction.  
   
Do not place API implementation directly inside  
React components.  
   
\## 11. IMPLEMENT REUSABLE API HOOKS  
   
Create feature-specific hooks for existing APIs.  
   
Authentication:  
   
\- useLogin  
\- useRegister  
\- useLogout  
\- useCurrentUser  
\- useForgotPassword  
\- useResetPassword  
\- useVerifyOTP  
   
Users:  
   
\- useUserProfile  
\- useUpdateProfile  
\- useUploadAvatar  
\- useChangePassword  
   
Listings:  
   
\- useListings  
\- useListingDetails  
\- useInfiniteListings  
\- useCreateListing  
\- useUpdateListing  
\- useDeleteListing  
\- useFeaturedListings  
\- useNearbyListings  
   
Categories:  
   
\- useCategories  
\- useCategoryDetails  
   
Bookings:  
   
\- useBookings  
\- useBookingDetails  
\- useCreateBooking  
\- useCancelBooking  
\- useUpdateBooking  
\- useAvailability  
   
Favorites:  
   
\- useFavorites  
\- useAddFavorite  
\- useRemoveFavorite  
   
Payments:  
   
\- usePaymentMethods  
\- useCreatePayment  
\- usePaymentStatus  
\- useTransactions  
   
Notifications:  
   
\- useNotifications  
\- useUnreadCount  
\- useMarkAsRead  
\- useMarkAllAsRead  
   
Dashboard:  
   
\- useDashboardStats  
\- useRecentActivity  
\- useEarnings  
   
Implement additional hooks for every existing feature.  
   
Only implement hooks backed by actual backend contracts.  
   
\## 12. REQUEST AND RESPONSE TYPES  
   
Use strict TypeScript throughout the API layer.  
   
Create reusable types where supported by the backend:  
   
\- ApiResponse\<T>  
\- PaginatedResponse\<T>  
\- ApiError  
\- PaginationParams  
\- SearchParams  
\- FilterParams  
\- SortParams  
\- ValidationErrors  
\- UploadResponse  
   
Define separate types for:  
   
\- Request payloads  
\- Response data  
\- Query parameters  
\- Create payloads  
\- Update payloads  
\- Error responses  
   
Use Zod for runtime validation at appropriate API  
boundaries.  
   
Infer TypeScript types from schemas where practical.  
   
Avoid any, unsafe type assertions, and duplicated  
type definitions.  
   
\## 13. API CACHING STRATEGY  
   
Implement feature-specific caching.  
   
Recommended initial stale times:  
   
\- Categories: 30 minutes  
\- Static configuration: 60 minutes  
\- User profile: 5 minutes  
\- Listing details: 2 minutes  
\- Listing search: 1 minute  
\- Favorites: 2 minutes  
\- Dashboard statistics: 1 minute  
\- Notifications: 30 seconds  
\- Bookings: 30 seconds  
\- Availability: 10–30 seconds  
\- Payment status: always verify when necessary  
   
Adjust according to business requirements.  
   
Invalidate relevant queries after mutations.  
   
Examples:  
   
Create listing:  
Refresh listing collections and owner statistics.  
   
Update listing:  
Refresh listing details and affected collections.  
   
Delete listing:  
Remove deleted details and update affected lists.  
   
Update profile:  
Synchronize current user and profile caches.  
   
Create booking:  
Refresh bookings, availability and dashboard data.  
   
Logout:  
Cancel pending private requests and clear private  
cached information.  
   
Avoid invalidating the entire application cache after  
every mutation.  
   
\## 14. SEARCH, FILTERS AND PAGINATION  
   
Implement reusable patterns for:  
   
\- Debounced search  
\- Server-side search  
\- Server-side filtering  
\- Server-side sorting  
\- Page-based pagination  
\- Cursor-based pagination  
\- Infinite scrolling  
\- Load more  
\- Previous data preservation  
\- URL query synchronization  
   
Use a search debounce of approximately 300–500ms.  
   
Cancel obsolete requests.  
   
Prevent stale search responses from overriding newer  
results.  
   
Reset pagination when search or filters change.  
   
Preserve filters when returning from details pages.  
   
\## 15. OPTIMISTIC UPDATES  
   
Implement optimistic updates where safe.  
   
Examples:  
   
\- Add to favorites  
\- Remove from favorites  
\- Mark notifications as read  
\- Simple preference changes  
   
For each optimistic mutation:  
   
1\. Cancel affected queries.  
2\. Save previous cache data.  
3\. Apply optimistic changes.  
4\. Execute the API request.  
5\. Roll back safely if the request fails.  
6\. Reconcile with the server response.  
   
Handle concurrent mutations correctly.  
   
Do not optimistically confirm payments, bookings,  
refunds, or other critical transactions.  
   
\## 16. GLOBAL LOADING AND FEEDBACK  
   
Create reusable components for:  
   
\- ApiError  
\- EmptyState  
\- LoadingState  
\- SkeletonLoader  
\- RetryButton  
\- OfflineBanner  
\- UploadProgress  
\- SubmitButton  
\- PageLoader  
   
Differentiate between:  
   
\- Initial loading  
\- Background fetching  
\- Mutation pending  
\- Pagination loading  
\- Refetching  
\- Uploading  
\- Empty results  
\- Request failure  
   
Use skeleton loaders for initial page content.  
   
Use button-level loading for form submissions.  
   
Preserve existing content during background refresh.  
   
Avoid blocking the entire application for individual  
API requests.  
   
Use Sonner for meaningful success and error feedback.  
   
\## 17. FORM INTEGRATION  
   
Integrate React Hook Form with Zod.  
   
Implement:  
   
\- Client-side validation  
\- Server-side validation  
\- Field-level error mapping  
\- Submission loading  
\- Duplicate submission prevention  
\- Dirty state management  
\- Default values  
\- Edit form initialization  
\- Successful submission handling  
   
Preserve entered form values when API requests fail.  
   
Do not overwrite unsaved edits during background  
refetching.  
   
\## 18. FILE UPLOAD ARCHITECTURE  
   
Create reusable upload services supporting existing  
backend requirements.  
   
Include:  
   
\- Single file upload  
\- Multiple file upload  
\- FormData  
\- Image upload  
\- Document upload  
\- Upload progress  
\- Upload cancellation  
\- File size validation  
\- File type validation  
\- File preview  
\- Upload error handling  
   
Allow the browser to generate multipart boundaries  
for FormData requests.  
   
Reuse existing cloud storage integrations.  
   
\## 19. STATE MANAGEMENT RULES  
   
Use TanStack Query for:  
   
\- API responses  
\- User profile data  
\- Listings  
\- Categories  
\- Bookings  
\- Notifications  
\- Transactions  
\- Dashboard data  
   
Use Zustand where appropriate for:  
   
\- Sidebar state  
\- Theme preferences  
\- Temporary UI selections  
\- Modal state  
\- Multi-step form state  
\- Global client-side preferences  
   
Use URL parameters for shareable search and filters.  
   
Use local React state for component-specific state.  
   
Avoid duplicating React Query server data in Zustand,  
Redux, Context, or useState.  
   
\## 20. NEXT.JS REQUIREMENTS  
   
If the application uses Next.js App Router:  
   
\- Preserve Server Components where appropriate.  
\- Keep authenticated server requests request-scoped.  
\- Prevent shared private caches across users.  
\- Support server-side data prefetching where useful.  
\- Use React Query hydration where appropriate.  
\- Avoid unnecessary client-side requests.  
\- Preserve existing SEO metadata.  
\- Avoid hydration mismatches.  
\- Keep server-only credentials on the server.  
\- Avoid unnecessary use client directives.  
\- Prevent duplicate server and browser fetching.  
\- Use a stable browser QueryClient.  
   
Keep browser-specific authentication logic separate  
from server-side API clients.  
   
\## 21. API PERFORMANCE AND SECURITY  
   
Implement:  
   
\- Request deduplication  
\- Request cancellation  
\- Efficient caching  
\- Minimal unnecessary refetching  
\- Safe authentication handling  
\- Safe error logging  
\- Development-only debugging  
\- Sensitive data redaction  
\- Duplicate submission protection  
\- Appropriate cache isolation  
   
Never log:  
   
\- Passwords  
\- Authorization headers  
\- Authentication tokens  
\- Payment card information  
\- OTP values  
\- Private API credentials  
   
Never treat client-side role checks as backend  
authorization.  
   
Preserve server-side verification for payments and  
other sensitive operations.  
   
\## 22. TESTING  
   
Use existing testing infrastructure and MSW where  
appropriate.  
   
Test:  
   
\- Successful GET requests  
\- POST, PUT, PATCH and DELETE requests  
\- API errors  
\- Validation errors  
\- Authentication expiration  
\- Concurrent token refresh  
\- Refresh failure  
\- Request cancellation  
\- Network failure  
\- Timeout handling  
\- Query caching  
\- Cache invalidation  
\- Pagination  
\- Optimistic update rollback  
\- Duplicate submission prevention  
\- Logout cache cleanup  
\- User account switching  
\- File uploads  
   
Run available:  
   
\- TypeScript checks  
\- ESLint  
\- Unit tests  
\- Integration tests  
\- Production build  
   
Fix issues introduced by the implementation.  
   
\## 23. MIGRATE THE ENTIRE APPLICATION  
   
Find every existing API request throughout the project.  
   
Replace scattered API implementations with the new  
centralized architecture.  
   
Review:  
   
\- All pages  
\- All components  
\- All forms  
\- All dashboards  
\- All custom hooks  
\- All context providers  
\- All stores  
\- All authentication flows  
   
Remove unused legacy API code after confirming  
successful migration.  
   
Preserve appropriate existing server-side data access.  
   
Do not leave two competing API architectures.  
   
\## 24. DOCUMENTATION  
   
Create or update API-ARCHITECTURE.md with:  
   
\- Complete folder structure  
\- API client configuration  
\- Authentication flow  
\- Token refresh flow  
\- Error handling strategy  
\- Query key conventions  
\- Caching strategy  
\- Environment configuration  
\- Request and response types  
\- Examples of GET requests  
\- Examples of mutations  
\- Pagination examples  
\- File upload examples  
\- Instructions for adding new endpoints  
\- Complete migration checklist  
   
\## 25. FINAL IMPLEMENTATION RULES  
   
Do not:  
   
\- Hardcode API URLs inside components.  
\- Write repeated try/catch blocks in every component.  
\- Fetch ordinary server data using scattered useEffect.  
\- Duplicate server state across multiple stores.  
\- Create unnecessary generic abstractions.  
\- Replace working APIs with dummy data.  
\- Change existing backend payloads.  
\- Remove existing functionality.  
\- Introduce breaking changes.  
\- Stop after implementing one feature.  
   
Complete the architecture and migrate every supported  
existing feature.  
   
At completion, provide:  
   
1\. Architecture summary.  
2\. Complete list of migrated APIs.  
3\. Created and modified files.  
4\. Dependencies installed.  
5\. Authentication implementation summary.  
6\. Caching configuration.  
7\. Testing and build results.  
8\. Missing backend endpoints or documentation.  
9\. Remaining integration issues.  
   
Start by analyzing the repository and then proceed  
directly with implementation.  
