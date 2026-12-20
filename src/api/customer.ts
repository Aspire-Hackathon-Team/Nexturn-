import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from './client.ts';
import { LIVE_INTERVAL } from './queryClient.ts';
import { useSession } from './session.ts';

type Params = Record<string, unknown>;

// --- Directory (no sign-in needed) ------------------------------------------------------------

export const useStats = () =>
  useQuery({ queryKey: ['stats'], queryFn: () => api.get('stats/') });

export const useCategories = () =>
  useQuery({ queryKey: ['categories'], queryFn: () => api.get('categories/'), staleTime: 5 * 60_000 });

export const useNeighborhoods = (category?: string) =>
  useQuery({
    queryKey: ['neighborhoods', category],
    queryFn: () => api.get('businesses/neighborhoods/', { category }),
    staleTime: 5 * 60_000,
  });

export const useBusinesses = (params: Params) =>
  useQuery({
    queryKey: ['businesses', params],
    queryFn: ({ signal }) => api.get('businesses/', params, signal),
    placeholderData: keepPreviousData,
  });

export const useBusiness = (slug?: string) =>
  useQuery({
    queryKey: ['business', slug],
    queryFn: () => api.get(`businesses/${slug}/`),
    enabled: Boolean(slug),
  });

/** Times of one professional on one day, with the reason when a time is not available. */
export const useSlots = (slug: string, service?: number, professional?: number, date?: string) =>
  useQuery({
    queryKey: ['slots', slug, service, professional, date],
    queryFn: ({ signal }) => api.get(`businesses/${slug}/slots/`, { service, professional, date }, signal),
    enabled: Boolean(service && professional && date),
    staleTime: 10_000,
  });

// --- My bookings ------------------------------------------------------------------------------

export const useMyAppointments = (params: Params) =>
  useQuery({
    queryKey: ['appointments', params],
    queryFn: ({ signal }) => api.get('appointments/', params, signal),
    placeholderData: keepPreviousData,
  });

export const useMyAppointment = (reference?: string) =>
  useQuery({
    queryKey: ['appointments', 'one', reference],
    queryFn: () => api.get(`appointments/${reference}/`),
    enabled: Boolean(reference),
  });

function useBookingAction<T>(run: (input: T) => Promise<any>, inline = false) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: run,
    // Also after an error: the booking or the free times have probably changed.
    onSettled: () => {
      client.invalidateQueries({ queryKey: ['appointments'] });
      client.invalidateQueries({ queryKey: ['slots'] });
    },
    meta: { inline },
  });
}

export const useBook = () => useBookingAction((body: Params) => api.post('appointments/', body));

export const useCancelBooking = () =>
  useBookingAction((reference: string) => api.post(`appointments/${reference}/cancel/`, {}));

export const useRescheduleBooking = () =>
  useBookingAction(({ reference, starts_at }: { reference: string; starts_at: string }) =>
    api.post(`appointments/${reference}/reschedule/`, { starts_at })
  );

export const useRateVisit = () =>
  useBookingAction(({ reference, rating }: { reference: string; rating: number }) =>
    api.put(`appointments/${reference}/rating/`, { rating })
  );

// --- Saved businesses -------------------------------------------------------------------------

export function useSavedBusinesses() {
  const signedIn = useSession((state) => state.signedIn);
  const client = useQueryClient();
  const query = useQuery({
    queryKey: ['saved'],
    queryFn: () => api.get('me/saved-businesses/', { page_size: 100 }),
    enabled: signedIn,
  });
  const toggle = useMutation({
    mutationFn: ({ slug, save }: { slug: string; save: boolean }) =>
      save ? api.put(`me/saved-businesses/${slug}/`) : api.delete(`me/saved-businesses/${slug}/`),
    onSettled: () => client.invalidateQueries({ queryKey: ['saved'] }),
  });
  const list = (signedIn && rows(query.data)) || [];
  return { list, toggle, isSaved: (slug: string) => list.some((item: any) => item.slug === slug) };
}

/** Some short lists have no pages. */
export const rows = (data: any): any[] => (Array.isArray(data) ? data : (data?.results ?? []));

// --- Live tracking (no sign-in needed) --------------------------------------------------------

const ENDED = ['COMPLETED', 'CANCELLED', 'REJECTED', 'NO_SHOW'];
const live = (query: { state: { data?: any } }) =>
  ENDED.includes(query.state.data?.status) ? false : LIVE_INTERVAL;

export const useTracker = (secret?: string) =>
  useQuery({
    queryKey: ['track', secret],
    queryFn: ({ signal }) => api.get(`track/${secret}/`, undefined, signal),
    refetchInterval: live,
  });

export const useTokenLookup = (token?: string) =>
  useQuery({
    queryKey: ['lookup', token],
    queryFn: ({ signal }) => api.get('track/lookup/', { token }, signal),
    enabled: Boolean(token),
    refetchInterval: live,
  });

export function useTrackerPreferences(secret: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (changes: Params) => api.patch(`track/${secret}/preferences/`, changes),
    onSettled: () => client.invalidateQueries({ queryKey: ['track', secret] }),
  });
}

// --- My messages ------------------------------------------------------------------------------

export function useInbox(params: Params = {}) {
  const signedIn = useSession((state) => state.signedIn);
  return useQuery({
    queryKey: ['notifications', params],
    queryFn: ({ signal }) => api.get('notifications/', params, signal),
    enabled: signedIn,
    refetchInterval: 60_000,
  });
}

export function useMarkRead() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (id: number | 'all') =>
      api.post(id === 'all' ? 'notifications/read-all/' : `notifications/${id}/read/`),
    onSettled: () => client.invalidateQueries({ queryKey: ['notifications'] }),
  });
}
