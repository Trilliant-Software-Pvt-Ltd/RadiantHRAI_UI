import { useMutation } from '@tanstack/react-query';
import { loginWithMicrosoft } from '@/features/auth/api/microsoftLoginApi';
import { useAuthStore } from '@/core/auth/authStore';

export function useMicrosoftLogin() {
  return useMutation({
    gcTime: 0,
    retry: false,
    mutationFn: async () => {
      const { user, accessToken } = await loginWithMicrosoft();
      useAuthStore.getState().setAuthenticated(user, accessToken);
      return user;
    },
  });
}
