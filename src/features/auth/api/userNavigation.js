import { z } from 'zod';

// Lenient on absent values so a user without a role or menus can still sign in.
export const userNavigationShape = {
  RoleID: z.number().int().nullish(),
  Menus: z
    .array(z.object({ ID: z.number().int().positive(), MenuName: z.string().trim().min(1) }))
    .nullish(),
};

export function mapUserNavigation({ RoleID, Menus }) {
  return {
    ...(RoleID > 0 ? { roleId: RoleID } : {}),
    ...(Menus ? { menus: Menus.map(({ ID, MenuName }) => ({ id: ID, name: MenuName })) } : {}),
  };
}
