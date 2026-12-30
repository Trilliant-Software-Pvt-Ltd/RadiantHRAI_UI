import { z } from 'zod';

const subMenuSchema = z.array(
  z.object({
    ScreenID: z.number().int().positive(),
    ScreenSequence: z.number(),
    ScreenTitle: z.string().trim().min(1),
    FormType: z.string(),
    ScreenName: z.string().nullable(),
    IsAssigned: z.boolean(),
  }),
);

export function mapSubMenus(data) {
  const parsed = subMenuSchema.safeParse(data);
  if (!parsed.success) throw new Error('The menu response is invalid.');
  return parsed.data
    .filter((item) => item.FormType === 'Form' && item.IsAssigned)
    .sort((first, second) => first.ScreenSequence - second.ScreenSequence)
    .map((item) => ({ id: item.ScreenID, label: item.ScreenTitle, screenName: item.ScreenName }));
}
