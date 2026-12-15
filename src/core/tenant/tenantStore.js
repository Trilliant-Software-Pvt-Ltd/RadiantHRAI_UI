import { create } from 'zustand';

export const useTenantStore = create((set) => ({
  tenantId: null,
  setTenant: (tenantId) => set({ tenantId }),
  clearTenant: () => set({ tenantId: null }),
}));
