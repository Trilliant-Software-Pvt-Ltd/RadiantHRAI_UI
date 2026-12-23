import { useMutation } from '@tanstack/react-query';
import { clearSessionState } from '@/core/auth/sessionLifecycle';
import { endSession } from '@/features/auth/api/loginApi';

export function useLogout() {
  return useMutation({
    mutationFn: endSession,
    retry: false,
    onSuccess: () => clearSessionState(),
  });
}
