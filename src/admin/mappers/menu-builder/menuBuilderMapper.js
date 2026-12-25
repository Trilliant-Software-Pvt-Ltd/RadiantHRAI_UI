import { z } from 'zod';

const id = z.number().int().safe().nonnegative();

const moduleSchema = z.array(
  z.object({
    ModuleId: id.positive(),
    name: z.string().trim().min(1),
  }),
);

const screenSchema = z.array(
  z.object({
    ScreenId: id,
    ScreenSubId: id,
    RDHR0000Id: id,
    ScreenSequence: id,
    ScreenTitle: z.string(),
    FormType: z.string(),
    ScreenType: z.string(),
    ScreenName: z.string(),
    IsDeactivated: z.boolean(),
  }),
);

function requireUnique(items, key, message) {
  if (new Set(items.map((item) => item[key])).size !== items.length) throw new Error(message);
  return items;
}

export function mapModules(data) {
  const parsed = moduleSchema.safeParse(data);
  if (!parsed.success) throw new Error('The module list response is invalid.');
  return requireUnique(
    parsed.data.map((item) => ({ id: String(item.ModuleId), name: item.name })),
    'id',
    'The module list contains duplicate IDs.',
  );
}

export function mapScreens(data) {
  const parsed = screenSchema.safeParse(data);
  if (!parsed.success) throw new Error('The screen configuration response is invalid.');
  return requireUnique(
    parsed.data.map((item) => ({
      screenId: String(item.ScreenId),
      parentId: String(item.ScreenSubId),
      moduleId: String(item.RDHR0000Id),
      sequence: item.ScreenSequence,
      title: item.ScreenTitle,
      formType: item.FormType,
      screenType: item.ScreenType,
      route: item.ScreenName.trim(),
      deactivated: item.IsDeactivated,
    })),
    'screenId',
    'The screen configuration contains duplicate screen IDs.',
  );
}

export function mapCreateScreenRequest(values) {
  return {
    ScreenId: Number(values.screenId),
    ScreenSubId: Number(values.parentId),
    RDHR0000Id: Number(values.moduleId),
    ScreenSequence: Number(values.sequence),
    ScreenTitle: values.title,
    FormType: values.formType,
    ScreenType: values.screenType,
    Icon: values.icon,
    IsSideMenu: values.sideMenu,
    ProjectName: values.projectName,
    ScreenName: values.route,
    IsApp: values.mobileApp,
  };
}

export function validateCreateScreenResponse(data) {
  if (data?.Icon !== 'success' || typeof data?.Message !== 'string' || !data.Message.trim()) {
    throw new Error('The save result could not be confirmed.');
  }
}
