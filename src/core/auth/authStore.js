import { create } from 'zustand';

export const AUTH_STATES = Object.freeze({
  INITIALIZING: 'initializing',
  UNAUTHENTICATED: 'unauthenticated',
  AUTHENTICATING: 'authenticating',
  MFA_REQUIRED: 'mfa-required',
  MFA_ENROLLMENT_REQUIRED: 'mfa-enrollment-required',
  AUTHENTICATED: 'authenticated',
  SESSION_EXPIRED: 'session-expired',
});

export const useAuthStore = create((set) => ({
  state: AUTH_STATES.INITIALIZING,
  accessToken: null,
  user: null,
  sessionGeneration: 0,
  mfaChallenge: null,
  setInitializing: () => set({ state: AUTH_STATES.INITIALIZING }),
  setAuthenticating: () => set({ state: AUTH_STATES.AUTHENTICATING }),
  setAuthenticated: (user, accessToken = null) =>
    set((store) => ({
      state: AUTH_STATES.AUTHENTICATED,
      user,
      accessToken,
      mfaChallenge: null,
      sessionGeneration: store.sessionGeneration + 1,
    })),
  setUnauthenticated: () =>
    set((store) => ({
      state: AUTH_STATES.UNAUTHENTICATED,
      user: null,
      accessToken: null,
      mfaChallenge: null,
      sessionGeneration: store.sessionGeneration + 1,
    })),
  setSessionExpired: () =>
    set((store) => ({
      state: AUTH_STATES.SESSION_EXPIRED,
      user: null,
      accessToken: null,
      mfaChallenge: null,
      sessionGeneration: store.sessionGeneration + 1,
    })),
  setMfaRequired: (challenge = null) =>
    set({
      state: AUTH_STATES.MFA_REQUIRED,
      user: null,
      accessToken: null,
      mfaChallenge: challenge,
    }),
  setMfaEnrollmentRequired: (challenge = null) =>
    set({
      state: AUTH_STATES.MFA_ENROLLMENT_REQUIRED,
      user: null,
      accessToken: null,
      mfaChallenge: challenge,
    }),
}));
