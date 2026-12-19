import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { create } from 'zustand';
import { type Membership, useAuth } from './auth.ts';
import { api } from './client.ts';
import { LIVE_INTERVAL } from './queryClient.ts';

/** Everything under /manage/{slug}/: the console of one business. */

const KEY = 'nexturn_active_business';

export const useConsole = create<{
  slug: string | null;
  walkInOpen: boolean;
  choose: (slug: string) => void;
  setWalkInOpen: (open: boolean) => void;
}>((set) => ({
  slug: localStorage.getItem(KEY),
  walkInOpen: false,
  choose: (slug) => {
    localStorage.setItem(KEY, slug);
    set({ slug });
  },
  setWalkInOpen: (walkInOpen) => set({ walkInOpen }),
}));

/**
 * The chosen business and what this person may do there.
 * Hiding buttons is only for comfort: the server checks every request again.
 */
export function useWorkspace() {
  const { memberships } = useAuth();
  const slug = useConsole((state) => state.slug);
  const active: Membership | undefined =
    memberships.find((item) => item.business === slug) ?? memberships[0];
  return {
    memberships,
    slug: active?.business ?? '',
    name: active?.business_name ?? '',
    status: active?.business_status,
    role: active?.role,
    timezone: active?.timezone ?? 'Asia/Karachi',
    currency: active?.currency ?? 'PKR',
    isOwner: active?.role === 'OWNER',
    isFrontDesk: active?.role === 'OWNER' || active?.role === 'RECEPTION',
  };
}

interface Options {
  params?: Record<string, unknown>;
  enabled?: boolean;
  live?: boolean;
}

/** `useManage('services/')` reads /manage/{active business}/services/ */
export function useManage(path: string, { params, enabled = true, live = false }: Options = {}) {
  const { slug } = useWorkspace();
  return useQuery({
    queryKey: ['manage', slug, path, params ?? {}],
    queryFn: ({ signal }) => api.get(`manage/${slug}/${path}`, params, signal),
    enabled: enabled && Boolean(slug),
    // Keep the old page while the next one loads, but never show another record's data.
    placeholderData: (previous: any, query) =>
      query?.queryKey[1] === slug && query.queryKey[2] === path ? previous : undefined,
    refetchInterval: live ? LIVE_INTERVAL : false,
  });
}

interface Call {
  method?: 'post' | 'put' | 'patch' | 'delete';
  path: string;
  body?: unknown;
}

/**
 * `save.mutate({ path: 'queue/start/' })`. Afterwards all data of this business is read again,
 * because one action changes the queue, the appointments, the reports and the messages.
 */
export function useManageAction({ inline = false } = {}) {
  const { slug } = useWorkspace();
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ method = 'post', path, body }: Call) =>
      api[method](`manage/${slug}/${path}`, body as object),
    onSettled: () => {
      client.invalidateQueries({ queryKey: ['manage', slug] });
      client.invalidateQueries({ queryKey: ['slots', slug] });
      client.invalidateQueries({ queryKey: ['business', slug] });
    },
    meta: { inline },
  });
}
