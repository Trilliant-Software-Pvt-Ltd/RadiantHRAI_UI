import { z } from 'zod';

const numericId = z
  .string()
  .refine(
    (value) => /^\d+$/.test(value) && Number.isSafeInteger(Number(value)) && Number(value) > 0,
    'Select an option.',
  );

const optionalNumber = z.preprocess((value) => {
  if (value === undefined || value === null || value === '') return null;
  return typeof value === 'string' ? Number(value.replace(/,/g, '')) : value;
}, z.number().finite().nonnegative('Enter a non-negative number.').nullable());

const salary = z.preprocess(
  (value) => (typeof value === 'string' ? value.replace(/,/g, '') : value),
  z.coerce.number().finite().positive('Enter a positive salary amount.'),
);

const eligibilityFields = [
  'minimumAge',
  'maximumAge',
  'minimumExperience',
  'maximumExperience',
  'hiringBudgetMinimum',
  'hiringBudgetMaximum',
  'referralBonus',
  'referralLimit',
];

const createFieldsSchema = z
  .object({
    name: z.string().trim().min(2, 'Enter a designation name.'),
    code: z.string().trim().min(2, 'Enter a designation code.'),
    department: numericId,
    level: numericId,
    minimum: salary,
    maximum: salary,
    responsibilities: z.string().trim(),
    eligibilityEnabled: z.boolean(),
    minimumAge: optionalNumber,
    maximumAge: optionalNumber,
    minimumExperience: optionalNumber,
    maximumExperience: optionalNumber,
    hiringBudgetMinimum: optionalNumber,
    hiringBudgetMaximum: optionalNumber,
    referralBonus: optionalNumber,
    referralLimit: optionalNumber,
  })
  .superRefine((values, ctx) => {
    const ranges = [['minimum', 'maximum']];
    if (values.eligibilityEnabled) {
      ranges.push(
        ['minimumAge', 'maximumAge'],
        ['minimumExperience', 'maximumExperience'],
        ['hiringBudgetMinimum', 'hiringBudgetMaximum'],
      );
    }
    for (const [minimum, maximum] of ranges) {
      if (
        values[minimum] !== null &&
        values[maximum] !== null &&
        values[maximum] < values[minimum]
      ) {
        ctx.addIssue({
          code: 'custom',
          path: [maximum],
          message: 'Maximum must be at least the minimum.',
        });
      }
    }
  });

export const designationCreateSchema = z.preprocess((values) => {
  if (!values || values.eligibilityEnabled !== false) return values;
  return {
    ...values,
    ...Object.fromEntries(eligibilityFields.map((field) => [field, null])),
  };
}, createFieldsSchema);
