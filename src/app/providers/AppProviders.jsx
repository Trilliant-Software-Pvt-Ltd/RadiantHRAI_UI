import { QueryClientProvider } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { BrowserRouter } from 'react-router-dom';
import { createQueryClient } from '@/core/api/queryClient';
import {
  registerSessionQueryClient,
  initializeSecureSession,
  clearSessionState,
} from '@/core/auth/sessionLifecycle';
import { useAuthStore, AUTH_STATES } from '@/core/auth/authStore';

export function AppProviders({ children }) {
  const [queryClient] = useState(createQueryClient);
  useEffect(() => {
    registerSessionQueryClient(queryClient);
    initializeSecureSession();
  }, [queryClient]);

  useEffect(
    () =>
      useAuthStore.subscribe((state) => {
        if (state.state === AUTH_STATES.SESSION_EXPIRED) {
          clearSessionState({ resetAuth: false });
        }
      }),
    [],
  );

  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>{children}</BrowserRouter>
    </QueryClientProvider>
  );
}
