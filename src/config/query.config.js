export const queryConfig = {
  staleTime: 30_000,
  gcTime: 5 * 60_000,
  refetchOnWindowFocus: false,
  retry: (failureCount, error) => {
    if (error?.status === 401 || error?.status === 403 || error?.status === 404) return false;
    return failureCount < 2;
  },
};
