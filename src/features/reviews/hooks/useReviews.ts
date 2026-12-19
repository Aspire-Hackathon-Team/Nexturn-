import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { businessKeys, reviewKeys, settingsKeys, STALE_TIMES } from '../../../lib/query/queryKeys.ts';
import { reviewApi, type ReviewRecord } from '../api/review.api.ts';

export function useReviews(businessId?: string) {
  return useQuery({
    queryKey: reviewKeys.list(businessId),
    queryFn: ({ signal }) => reviewApi.list(businessId, signal),
    staleTime: STALE_TIMES.REVIEWS,
  });
}

export function useAddReview() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: ReviewRecord) => reviewApi.create(payload),
    onSuccess: (_created, vars) => {
      qc.invalidateQueries({ queryKey: reviewKeys.all });
      qc.invalidateQueries({ queryKey: businessKeys.detail(vars.businessId) });
      qc.invalidateQueries({ queryKey: businessKeys.lists() });
      qc.invalidateQueries({ queryKey: settingsKeys.snapshot() });
    },
  });
}
