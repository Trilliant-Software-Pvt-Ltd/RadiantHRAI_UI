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
import { useThemeStore } from '@/core/theme/themeStore';

export function AppProviders({ children }) {
  const [queryClient] = useState(createQueryClient);
  useEffect(() => {
    registerSessionQueryClient(queryClient);
    initializeSecureSession();
  }, [queryClient]);

  useEffect(() => {
    const applyTheme = ({ mode, colorTheme, increaseContrast, reduceMotion }) => {
      document.documentElement.dataset.colorMode = mode;
      document.documentElement.dataset.colorTheme = colorTheme;
      document.documentElement.dataset.increaseContrast = String(increaseContrast);
      document.documentElement.dataset.reduceMotion = String(reduceMotion);
    };

    applyTheme(useThemeStore.getState());
    const unsubscribe = useThemeStore.subscribe(applyTheme);
    const media = window.matchMedia?.('(prefers-color-scheme: dark)');
    const handleChange = () => useThemeStore.getState().syncSystemMode();
    media?.addEventListener('change', handleChange);
    return () => {
      unsubscribe();
      media?.removeEventListener('change', handleChange);
    };
  }, []);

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
