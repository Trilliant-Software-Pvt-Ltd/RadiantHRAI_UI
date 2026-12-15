import { QueryClient } from '@tanstack/react-query';
import { queryConfig } from '@/config/query.config';

export function createQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: queryConfig.staleTime,
        gcTime: queryConfig.gcTime,
        refetchOnWindowFocus: queryConfig.refetchOnWindowFocus,
        retry: queryConfig.retry,
      },
      mutations: {
        retry: false,
      },
    },
  });
}
