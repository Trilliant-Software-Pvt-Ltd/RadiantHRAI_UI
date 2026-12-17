import { z } from 'zod';

export const companyProfileSchema = z.object({
  organizationName: z.string().trim().min(2, 'Enter an organization name.'),
  shortName: z
    .string()
    .trim()
    .min(2, 'Use at least 2 characters.')
    .max(10, 'Use no more than 10 characters.'),
  legalName: z.string().trim().min(2, 'Enter the legal name.'),
  industry: z.string().min(1, 'Select an industry.'),
  phone: z.string().optional(),
  email: z.string().email('Enter a valid email address.').or(z.literal('')),
});

export const entitySchema = z
  .object({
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
  })
  .superRefine((value, context) => {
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
  code: z.string().trim().min(2, 'Enter a code.'),
  head: z.string().trim().optional(),
  active: z.boolean(),
});

export const gstinSchema = z.object({
  gstin: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/, 'Enter a valid 15-character GSTIN.'),
});

export const organizationSchema = z.object({
  organizationName: z.string().trim().min(2, 'Enter an organization name.'),
  shortName: z.string().trim().min(2).max(10, 'Use 2 to 10 characters.'),
  industry: z.string().trim().min(1, 'Select an industry.'),
  establishedDate: z.string().optional(),
});

export const departmentSchema = z.object({
  name: z.string().trim().min(2, 'Enter a department name.'),
  code: z.string().trim().min(2, 'Enter a department code.'),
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
});
