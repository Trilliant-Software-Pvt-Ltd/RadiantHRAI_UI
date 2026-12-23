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
import { restoreSession } from '@/features/auth/api/loginApi';
import { useThemeStore } from '@/core/theme/themeStore';
import { ToastProvider } from '@/shared/components/feedback/ToastProvider';

export function AppProviders({ children }) {
  const [queryClient] = useState(createQueryClient);
  useEffect(() => {
    registerSessionQueryClient(queryClient);
    initializeSecureSession(restoreSession);
  }, [queryClient]);

  useEffect(() => {
    let previousMode;
    let transitionTimeout;
    const applyTheme = ({ mode, colorTheme, increaseContrast, reduceMotion }) => {
      if (previousMode !== undefined && previousMode !== mode) {
        document.documentElement.dataset.themeTransition = 'true';
        window.clearTimeout(transitionTimeout);
        transitionTimeout = window.setTimeout(() => {
          delete document.documentElement.dataset.themeTransition;
          transitionTimeout = undefined;
        }, 250);
      }

      document.documentElement.dataset.colorMode = mode;
      document.documentElement.dataset.colorTheme = colorTheme;
      document.documentElement.dataset.increaseContrast = String(increaseContrast);
      document.documentElement.dataset.reduceMotion = String(reduceMotion);
      previousMode = mode;
    };

    applyTheme(useThemeStore.getState());
    const unsubscribe = useThemeStore.subscribe(applyTheme);
    const media = window.matchMedia?.('(prefers-color-scheme: dark)');
    const handleChange = () => useThemeStore.getState().syncSystemMode();
    media?.addEventListener('change', handleChange);
    return () => {
      unsubscribe();
      media?.removeEventListener('change', handleChange);
      window.clearTimeout(transitionTimeout);
      delete document.documentElement.dataset.themeTransition;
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
      <ToastProvider>
        <BrowserRouter>{children}</BrowserRouter>
      </ToastProvider>
    </QueryClientProvider>
  );
}
