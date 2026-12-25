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

export function mapOrganizationSelection(organization) {
  if (!organization) return null;
  return {
    id: organization.RDHR0000IID,
    name: organization.RDHR0000IName,
    encryptedId: organization.RDHR0000IID_Encrypted,
  };
}

export const mapOrganizationStructure = (organizations = []) => {
  if (!Array.isArray(organizations)) return [];

  return organizations.map((organization) => ({
    id: organization.RDHR0000IID ?? organization.organizationId,
    encryptedId: organization.RDHR0000IID_Encrypted,
    name: organization.organizationName,
    kind: 'Organization',
    address: {
      address:
        typeof organization.AddressLine1 === 'string' ? organization.AddressLine1.trim() : '',
      pinCode: typeof organization.PostalCode === 'string' ? organization.PostalCode.trim() : '',
      city: typeof organization.City === 'string' ? organization.City.trim() : '',
      state: typeof organization.State === 'string' ? organization.State.trim() : '',
    },

    children: (organization.entities ?? []).map((entity) => ({
      id: `entity:${entity.entityId}`,
      recordId: entity.entityId,
      encryptedId: entity.RDHR0000IIID_Encrypted,
      name: entity.entityName,
      kind: 'Entity',

      children: (entity.subEntities ?? []).map((subEntity) => ({
        id: `subEntity:${subEntity.subEntityId}`,
        recordId: subEntity.subEntityId,
        encryptedId: subEntity.RDHR0000IIIID_Encrypted,
        name: subEntity.subEntityName,
        kind: 'Sub-entity',

        children: (subEntity.cells ?? []).map((cell) => ({
          id: `cell:${cell.cellId}`,
          recordId: cell.cellId,
          encryptedId: cell.RDHR0000IVID_Encrypted,
          name: cell.cellName,
          kind: 'Cell',
        })),
      })),
    })),
  }));
};

export function mapChildUnitRecord(data, scope, fields) {
  if (
    !data ||
    Array.isArray(data) ||
    ![scope.organizationId, scope.entityId, scope.recordId].every(
      (id) => typeof id === 'number' && Number.isFinite(id),
    ) ||
    data.RDHR0000IID !== scope.organizationId ||
    data.RDHR0000IIID !== scope.entityId ||
    typeof data[fields.encryptedId] !== 'string' ||
    !data[fields.encryptedId].trim() ||
    typeof data[fields.name] !== 'string' ||
    typeof data.IsDefault !== 'boolean'
  ) {
    throw new Error('Invalid unit details response or mismatched organization/entity.');
  }
  const record = {
    recordId: scope.recordId,
    organizationId: data.RDHR0000IID,
    entityId: data.RDHR0000IIID,
    encryptedId: data[fields.encryptedId],
    name: data[fields.name],
    isDefault: data.IsDefault,
  };
  for (const [field, backendField, type] of [
    ['code', fields.code, 'string'],
    ['active', 'IsActive', 'boolean'],
    ['deactivated', 'IsDeactivated', 'boolean'],
    ['createdByUser', 'CreatedByUser', 'string'],
    ['createdDate', 'CreatedDate', 'string'],
    ['sourceId', 'SourceID', 'string'],
    ['headId', 'HEAD_RDHR0000XIVID', 'number'],
  ]) {
    const value = data[backendField];
    if (
      value !== null &&
      (typeof value !== type || (type === 'number' && !Number.isFinite(value)))
    ) {
      throw new Error('Invalid unit details response.');
    }
    record[field] = value;
  }
  return record;
}

export function mapChildUnitRequest(unit, fields) {
  if (
    ![unit.organizationId, unit.entityId].every(
      (id) => typeof id === 'number' && Number.isFinite(id),
    ) ||
    typeof unit.name !== 'string' ||
    !unit.name.trim() ||
    typeof unit.isDefault !== 'boolean' ||
    (unit.encryptedId != null && (typeof unit.encryptedId !== 'string' || !unit.encryptedId.trim()))
  ) {
    throw new Error('Select a valid company and parent entity before saving.');
  }
  for (const [field, type] of [
    ['code', 'string'],
    ['active', 'boolean'],
    ['deactivated', 'boolean'],
    ['createdByUser', 'string'],
    ['createdDate', 'string'],
    ['sourceId', 'string'],
    ['headId', 'number'],
  ]) {
    const value = unit[field];
    if (
      value !== null &&
      (typeof value !== type || (type === 'number' && !Number.isFinite(value)))
    ) {
      throw new Error('Load valid unit details before saving.');
    }
  }
  return {
    ...(unit.encryptedId != null ? { [fields.encryptedId]: unit.encryptedId } : {}),
    RDHR0000IID: unit.organizationId,
    RDHR0000IIID: unit.entityId,
    [fields.name]: unit.name,
    [fields.code]: unit.code,
    IsDefault: unit.isDefault,
    IsActive: unit.active,
    IsDeactivated: unit.deactivated,
    HEAD_RDHR0000XIVID: unit.headId,
    CreatedByUser: unit.createdByUser,
    CreatedDate: unit.createdDate,
    SourceID: unit.sourceId,
  };
}

export function validateChildUnitSaveResponse(data) {
  if (typeof data?.Message !== 'string' || !data.Message.trim()) {
    throw new Error('Record save was not confirmed. Check the unit list before retrying.');
  }
  if (data.Icon === 'error') throw new Error(data.Message);
  if (data.Icon !== 'success') {
    throw new Error('Record save was not confirmed. Check the unit list before retrying.');
  }
  return data.Message;
}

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

function mapBrandingPreview(value) {
  if (value == null || value === '') return null;
  const unavailable = { src: null };
  if (typeof value !== 'string') return unavailable;
  const input = value.trim();
  const dataUrl = /^data:image\/(?:png|jpe?g|gif|webp);base64,([\s\S]*)$/i.exec(input);
  if (/^data:/i.test(input) && !dataUrl) return unavailable;
  const base64 = (dataUrl ? dataUrl[1] : input).replace(/\s/g, '');
  if (!base64 || !/^[A-Za-z0-9+/]+={0,2}$/.test(base64) || base64.length % 4 === 1) {
    return unavailable;
  }
  let header;
  try {
    header = atob(base64.slice(0, 16));
  } catch {
    return unavailable;
  }
  let mimeType;
  if (header.startsWith('\x89PNG\r\n\x1a\n')) mimeType = 'image/png';
  else if (header.startsWith('\xff\xd8\xff')) mimeType = 'image/jpeg';
  else if (header.startsWith('GIF87a') || header.startsWith('GIF89a')) mimeType = 'image/gif';
  else if (header.startsWith('RIFF') && header.slice(8, 12) === 'WEBP') mimeType = 'image/webp';
  else return unavailable;
  return { src: `data:${mimeType};base64,${base64}` };
}

export function mapOrganizationProfile(data, selectedOrganization) {
  if (
    !data ||
    Array.isArray(data) ||
    typeof data.RDHR0000IID_Encrypted !== 'string' ||
    !data.RDHR0000IID_Encrypted.trim() ||
    typeof data.RDHR0000IName !== 'string' ||
    !data.RDHR0000IName.trim() ||
    (selectedOrganization.id != null && data.RDHR0000IID !== selectedOrganization.id)
  ) {
    throw new Error('Invalid organization details or mismatched organization.');
  }

  const profile = {};
  for (const [field, key] of Object.entries(profileFields)) {
    if (field === 'logo' || field === 'stamp') continue;
    const value = data[key];
    if (value != null && typeof value !== 'string') {
      throw new Error('Invalid organization details.');
    }
    profile[field] = value ?? '';
  }
  profile.establishedDate = profile.establishedDate.split('T')[0];
  return {
    ...profile,
    legalName: '',
    logo: null,
    stamp: null,
    logoPreview: mapBrandingPreview(data.RDHR0000ILogo),
    stampPreview: mapBrandingPreview(data.Stamp),
  };
}

export function mapUpdateOrganizationRequest(encryptedId, values, dirtyFields) {
  if (typeof encryptedId !== 'string' || !encryptedId.trim()) {
    throw new Error('Select an organization with an encrypted ID.');
  }
  const form = mapCreateOrganizationRequest(values, { dirtyFiles: dirtyFields });
  form.append('RDHR0000IID_Encrypted', encryptedId);
  return form;
}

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

export function mapCreateOrganizationRequest(company, { dirtyFiles } = {}) {
  const form = new FormData();
  for (const [field, key] of Object.entries(profileFields)) {
    const value = company[field];
    if (value == null) continue;
    if ((field === 'logo' || field === 'stamp') && (!value || (dirtyFiles && !dirtyFiles[field]))) {
      continue;
    }
    form.append(key, value);
  }

  return form;
}

export function validateCreateOrganizationResponse(data, action = 'creation') {
  if ((data?.Icon ?? data?.icon) !== 'success') {
    throw new Error(`Organization ${action} was not confirmed. Check before submitting again.`);
  }
}
