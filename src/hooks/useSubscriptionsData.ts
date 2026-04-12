import { useCallback, useEffect, useState } from 'react';
import {
  fetchSubscriptions,
  PaginatedSubscriptions,
  SubscriptionFilters,
  VISIBLE_SUBSCRIPTION_STATUSES
} from '../utils/api/subscriptionService';

interface UseSubscriptionsOptions {
  initialFilters?: SubscriptionFilters;
}

const defaultFilters: SubscriptionFilters = {
  page: 1,
  limit: 20,
  statuses: [...VISIBLE_SUBSCRIPTION_STATUSES]
};

export const useSubscriptionsData = (
  options: UseSubscriptionsOptions = {}
) => {
  const { initialFilters = defaultFilters } = options;
  const [filters, setFilters] = useState<SubscriptionFilters>(() => ({
    ...initialFilters,
    ...(initialFilters.statuses ? { statuses: [...initialFilters.statuses] } : {})
  }));
  const [data, setData] = useState<PaginatedSubscriptions | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadSubscriptions = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetchSubscriptions(filters);
      setData(response);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to load subscriptions';
      setError(message);
      console.error('Subscription fetch failed:', err);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    loadSubscriptions();
  }, [loadSubscriptions]);

  const updateFilters = (newFilters: Partial<SubscriptionFilters>, resetPage = true) => {
    setFilters((prev) => {
      const nextFilters: SubscriptionFilters = {
        ...prev,
        ...newFilters,
        ...(resetPage && !('page' in newFilters) ? { page: 1 } : {})
      } as SubscriptionFilters;

      if (newFilters.statuses) {
        nextFilters.statuses = [...newFilters.statuses];
      }

      return nextFilters;
    });
  };

  const setPage = (page: number) => {
    updateFilters({ page }, false);
  };

  return {
    subscriptions: data?.subscriptions ?? [],
    pagination: data?.pagination,
    loading,
    error,
    filters,
    updateFilters,
    setPage,
    refetch: loadSubscriptions
  };
};

export type UseSubscriptionsReturn = ReturnType<typeof useSubscriptionsData>;
