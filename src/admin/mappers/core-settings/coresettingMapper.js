import { AppError } from '@/core/errors/apiError';

const organizationFields = {
  organizationName: 'RDHR0000IName',
  shortName: 'ShortName',
  industry: 'IndustryType',
  establishedDate: 'EstablishedDate',
  addressLine1: 'AddressLine1',
  addressLine2: 'AddressLine2',
  addressLine3: 'AddressLine3',
  city: 'City',
  state: 'State',
  country: 'Country',
  postalCode: 'PostalCode',
  pan: 'PAN',
  gstNumber: 'GSTNumber',
  tan: 'TAN',
  taxpayerType: 'TaxpayerType',
  registrationStatus: 'GSTRegistrationStatus',
  constitution: 'ConstitutionOfBusiness',
};

export const mapOrganizationStructure = (organizations = []) => {
  if (!Array.isArray(organizations)) return [];

  return organizations.map((organization) => ({
    id: organization.organizationId,
    name: organization.organizationName,
    kind: "Organization",

    children: (organization.entities ?? []).map((entity) => ({
      id: entity.entityId,
      name: entity.entityName,
      kind: "Entity",

      children: (entity.subEntities ?? []).map((subEntity) => ({
        id: subEntity.subEntityId,
        name: subEntity.subEntityName,
        kind: "Sub Entity",

        children: (subEntity.cells ?? []).map((cell) => ({
          id: cell.cellId,
          name: cell.cellName,
          kind: "Cell",
        })),
      })),
    })),
  }));
};

const profileFields = {
  ...organizationFields,
  managerName: 'ManagerName',
  phone: 'PhoneNumber',
  email: 'EmailAddress',
  website: 'Website',
  cin: 'CIN',
  logo: 'RDHR0000ILogo',
  stamp: 'Stamp',
};

export function mapGstinCompany(data, gstin) {
  const fields = new Map(
    Object.entries(data ?? {}).map(([key, value]) => [key.toLowerCase(), value]),
  );
  function text(key) {
    const value = fields.get(key.toLowerCase());
    if (value == null) return '';
    if (typeof value !== 'string') throw new Error('Invalid GST organization details.');
    return value.trim();
  }

  const company = Object.fromEntries(
    Object.entries(organizationFields).map(([field, key]) => [field, text(key)]),
  );
  const { organizationName, gstNumber } = company;
  if (!organizationName || (gstNumber && gstNumber.toUpperCase() !== gstin)) {
    throw new AppError({
      code: 'GSTIN_NOT_FOUND',
      message: 'No matching organization details were returned for this GSTIN.',
    });
  }

  company.establishedDate = company.establishedDate.split('T')[0];
  return company;
}

export function mapCreateOrganizationRequest(company) {
  const form = new FormData();
  for (const [field, key] of Object.entries(profileFields)) {
    if (company[field]) form.append(key, company[field]);
  }

  return form;
}

export function validateCreateOrganizationResponse(data) {
  if ((data?.Icon ?? data?.icon) !== 'success') {
    throw new Error('Organization creation was not confirmed. Check before submitting again.');
  }
}
