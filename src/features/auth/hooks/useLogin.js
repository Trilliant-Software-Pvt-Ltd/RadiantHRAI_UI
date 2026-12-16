import { useMutation } from '@tanstack/react-query';
import { login } from '@/features/auth/api/loginApi';
import { useAuthStore } from '@/core/auth/authStore';

export function useLogin() {
  return useMutation({
    gcTime: 0,
    retry: false,
    mutationFn: async (credentials) => {
      const { user, accessToken } = await login(credentials);
      useAuthStore.getState().setAuthenticated(user, accessToken);
    },
  });
}
