import { z } from 'zod';

const id = z.number().int().safe().positive();
const modulesSchema = z.array(
  z.object({
    ModuleId: id,
    name: z.string().trim().min(1),
    AuthScreens: z.string(),
  }),
);
const screensSchema = z.array(
  z.object({
    ScreenID: id,
    ScreenTitle: z.string().trim().min(1),
    FormType: z.string().trim().min(1),
    IsAssigned: z.boolean(),
  }),
);

function unique(items, message) {
  if (new Set(items.map((item) => item.id)).size !== items.length) throw new Error(message);
  return items;
}

export function mapAccessModules(data) {
  const parsed = modulesSchema.safeParse(data);
  if (!parsed.success) throw new Error('The module access list response is invalid.');
  return unique(
    parsed.data.map((item) => ({
      id: item.ModuleId,
      name: item.name,
      count: item.AuthScreens,
    })),
    'The module access list contains duplicate IDs.',
  );
}

export function mapAccessScreens(data) {
  const parsed = screensSchema.safeParse(data);
  if (!parsed.success) throw new Error('The screen access list response is invalid.');
  return unique(
    parsed.data.map((item) => ({
      id: item.ScreenID,
      title: item.ScreenTitle,
      type: item.FormType,
      assigned: item.IsAssigned,
    })),
    'The screen access list contains duplicate IDs.',
  );
}

export function mapUpdateAccessRequest({ roleId, moduleId, screenIds }) {
  if (
    !id.safeParse(roleId).success ||
    !id.safeParse(moduleId).success ||
    !z.array(id).safeParse(screenIds).success ||
    new Set(screenIds).size !== screenIds.length
  ) {
    throw new Error('The selected role, module, or screens are invalid.');
  }
  return { ModuleID: moduleId, Dto: { RDHR0000LIVID: roleId, ScreenIDs: screenIds } };
}
