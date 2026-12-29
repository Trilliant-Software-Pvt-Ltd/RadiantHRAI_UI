import { z } from 'zod';

const entityFormSchema = z.object({
  name: z.string().trim().min(2, 'Enter a name.'),
  code: z.string().trim().min(2, 'Enter a code.'),
  sameAddress: z.boolean(),
  address: z.string().trim(),
  pinCode: z.string().trim(),
  city: z.string().trim(),
  state: z.string(),
  phone: z.string().trim().min(1, 'Enter a phone number.'),
  email: z.string().trim().email('Enter a valid email address.'),
  useOrganizationBranding: z.boolean(),
  website: z.string().optional(),
  logo: z
    .preprocess(
      (files) => files?.[0],
      z.file().mime(['image/png', 'image/jpeg'], 'Choose a PNG or JPG image.').optional(),
    )
    .optional(),
});

export const entityEditSchema = entityFormSchema.extend({
  address: z.string().trim().min(1, 'Enter an address.'),
});

export const entitySchema = entityFormSchema.superRefine((value, context) => {
  if (!value.sameAddress) {
    for (const [field, message] of [
      ['address', 'Enter an address.'],
      ['pinCode', 'Enter a PIN code.'],
      ['city', 'Enter a city.'],
      ['state', 'Select a state.'],
    ]) {
      if (!value[field]) context.addIssue({ code: 'custom', path: [field], message });
    }
  }
});

export const structureChildSchema = z.object({
  name: z.string().trim().min(2, 'Enter a name.'),
  code: z.string().trim(),
  active: z.boolean().nullable(),
  headId: z.string(),
});

export const gstinSchema = z.object({
  gstin: z
    .string()
    .trim()
    .toUpperCase()
    .length(15, {
      error: ({ input }) => `GSTIN has 15 characters. You've entered ${input.length}.`,
    })
    .regex(/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/, 'Enter a valid 15-character GSTIN.'),
});

export const organizationSchema = z.object({
  organizationName: z
    .string()
    .trim()
    .min(2, 'Enter an organization name.')
    .max(100, 'Use up to 100 characters.'),
  shortName: z.string().trim().min(2).max(50, 'Use 2 to 50 characters.'),
  industry: z.string().trim().min(1, 'Select an industry.'),
  establishedDate: z.string().optional(),
});

const brandingImage = z
  .file()
  .mime(['image/png', 'image/jpeg'], 'Choose a PNG or JPG image.')
  .nullish();

function validLogoDimensions(file) {
  if (!file || !['image/png', 'image/jpeg'].includes(file.type)) return Promise.resolve(true);
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      URL.revokeObjectURL(url);
      resolve(image.naturalWidth >= 200 && image.naturalWidth === image.naturalHeight);
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(false);
    };
    image.src = url;
  });
}

export const companyProfileSchema = organizationSchema.extend({
  managerName: z.string().trim(),
  legalName: z.string().trim(),
  phone: z.string().trim(),
  email: z.string().trim().email('Enter a valid email address.').or(z.literal('')),
  website: z.string().trim().url('Enter a valid website URL.').or(z.literal('')),
  addressLine1: z.string().trim().min(1, 'Enter an address.').max(100),
  addressLine2: z.string().trim().max(100),
  gstNumber: z.string().trim().optional(),
  postalCode: z.string().trim().min(1, 'Enter a PIN code.').max(20),
  city: z.string().trim().min(1, 'Enter a city.').max(50),
  state: z.string().trim().min(1, 'Enter a state.').max(50),
  country: z.string().trim().min(1, 'Enter a country.').max(50),
  pan: z.string().trim().max(12),
  cin: z.string().trim(),
  tan: z
    .string()
    .trim()
    .max(20)
    .regex(/^[\x20-\x7E]*$/, 'Use only ASCII characters.'),
  logo: brandingImage,
  stamp: brandingImage,
});

export const gstCompanyProfileSchema = companyProfileSchema.extend({
  phone: z.string().trim().min(1, 'Enter a phone number.'),
  email: z
    .string()
    .trim()
    .min(1, 'Enter an email address.')
    .email('Enter a full email address, e.g. hr@northwindlogistics.in.'),
  logo: z
    .file()
    .mime(['image/png', 'image/jpeg'], 'Choose a PNG or JPG image.')
    .nullish()
    .refine(validLogoDimensions, 'Choose a square image of at least 200 × 200 px.'),
  stamp: z
    .file()
    .mime('image/png', 'Choose a PNG image.')
    .max(1024 * 1024, 'Choose a file up to 1 MB.')
    .nullish(),
});

export const departmentSchema = z.object({
  name: z.string().trim().min(2, 'Enter a department name.'),
  code: z.string().trim().min(2, 'Enter a department code.'),
});

export const subDepartmentSchema = z.object({
  name: z.string().trim().min(1, 'Enter a sub-department name.'),
});

export const departmentSaveSchema = departmentSchema.extend({
  costCenter: z.string().trim(),
  headId: z
    .string()
    .trim()
    .refine(
      (value) =>
        !value || (/^\d+$/.test(value) && Number.isSafeInteger(Number(value)) && Number(value) > 0),
      'Enter a valid employee ID.',
    )
    .transform((value) => (value ? Number(value) : null)),
  entityId: z.string(),
});

export const gradeSchema = z.object({
  name: z.string().trim().min(1, 'Enter a grade name.'),
  description: z.string().trim().min(1, 'Enter a description.'),
});

const designationSalarySchema = z.preprocess(
  (value) => (typeof value === 'string' ? value.replace(/,/g, '') : value),
  z.coerce.number().positive('Enter a positive salary amount.'),
);

export const designationSchema = z
  .object({
    name: z.string().trim().min(2, 'Enter a designation name.'),
    code: z.string().trim().min(2, 'Enter a designation code.'),
    minimum: designationSalarySchema,
    maximum: designationSalarySchema,
  })
  .refine((value) => value.maximum >= value.minimum, {
    path: ['maximum'],
    message: 'Maximum salary must be at least the minimum.',
  });

export const locationSchema = z.object({
  name: z.string().trim().min(2, 'Enter a name.'),
  code: z.string().trim().min(2, 'Enter a code.'),
  gst: z.string().optional(),
  professionalTax: z.boolean().optional(),
  lwf: z.boolean().optional(),
  nationality: z.string().optional(),
  currency: z.string().optional(),
  currencySymbol: z.string().optional(),
  timeZone: z.string().optional(),
  isDefault: z.boolean().optional(),
  isDeactivated: z.boolean().optional(),
  countryId: z.string().optional(),
});

export const countryDetailsSchema = locationSchema.extend({
  isDefault: z.boolean(),
});
