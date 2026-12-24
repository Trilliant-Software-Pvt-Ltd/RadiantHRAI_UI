export function mapEntityRecord(data, { organizationId, recordId }) {
  if (
    !data ||
    Array.isArray(data) ||
    typeof organizationId !== 'number' ||
    !Number.isFinite(organizationId) ||
    typeof recordId !== 'number' ||
    !Number.isFinite(recordId) ||
    data.RDHR0000IID !== organizationId ||
    data.RDHR0000IIID !== recordId ||
    typeof data.RDHR0000IIID_Encrypted !== 'string' ||
    !data.RDHR0000IIID_Encrypted.trim() ||
    typeof data.IsActive !== 'boolean' ||
    typeof data.IsDeactivated !== 'boolean' ||
    typeof data.LogoSameAsOrganization !== 'boolean' ||
    !Object.hasOwn(data, 'Logo') ||
    !Object.hasOwn(data, 'Stamp')
  ) {
    throw new Error('Invalid entity details response or mismatched organization/entity.');
  }

  const record = {
    recordId: data.RDHR0000IIID,
    encryptedId: data.RDHR0000IIID_Encrypted,
    organizationId: data.RDHR0000IID,
    active: data.IsActive,
    deactivated: data.IsDeactivated,
    useOrganizationBranding: data.LogoSameAsOrganization,
    logo: data.Logo,
    stamp: data.Stamp,
  };
  for (const [field, backendField] of Object.entries({
    organizationName: 'RDHR0000IName',
    name: 'RDHR0000IIName',
    code: 'RDHR0000IIShortName',
    address: 'RDHR0000IIAddress',
    phone: 'PhoneNo',
    email: 'Email',
    createdDate: 'CreatedDate',
  })) {
    if (typeof data[backendField] !== 'string') {
      throw new Error('Invalid entity details response.');
    }
    record[field] = data[backendField];
  }
  for (const [field, backendField] of Object.entries({
    createdByUser: 'CreatedByUser',
    sourceId: 'SourceID',
  })) {
    if (data[backendField] !== null && typeof data[backendField] !== 'string') {
      throw new Error('Invalid entity details response.');
    }
    record[field] = data[backendField];
  }
  return record;
}

export function mapCreateEntityRequest(entity) {
  if (typeof entity.organizationId !== 'number' || !Number.isFinite(entity.organizationId)) {
    throw new Error('Select a company with a valid organization ID before creating an entity.');
  }
  const form = new FormData();
  const editing = entity.encryptedId != null;
  if (editing) {
    if (
      typeof entity.encryptedId !== 'string' ||
      !entity.encryptedId.trim() ||
      typeof entity.recordId !== 'number' ||
      !Number.isFinite(entity.recordId) ||
      typeof entity.active !== 'boolean' ||
      typeof entity.deactivated !== 'boolean' ||
      typeof entity.createdDate !== 'string' ||
      ['createdByUser', 'sourceId'].some(
        (field) => entity[field] !== null && typeof entity[field] !== 'string',
      )
    ) {
      throw new Error('Load valid entity details before saving changes.');
    }
    form.append('RDHR0000IIID_Encrypted', entity.encryptedId);
    form.append('RDHR0000IIID', String(entity.recordId));
    form.append('IsDeactivated', String(entity.deactivated));
    form.append('CreatedDate', entity.createdDate);
  }
  if (entity.createdByUser != null) form.append('CreatedByUser', entity.createdByUser);
  if (entity.sourceId != null) form.append('SourceID', entity.sourceId);
  form.append('RDHR0000IID', String(entity.organizationId));
  form.append('RDHR0000IName', entity.organizationName);
  form.append('RDHR0000IIName', entity.name);
  form.append('RDHR0000IIShortName', entity.code);
  form.append(
    'RDHR0000IIAddress',
    editing
      ? entity.address
      : [entity.address, entity.pinCode, entity.city, entity.state].join(', '),
  );
  form.append('PhoneNo', entity.phone);
  form.append('Email', entity.email);
  form.append('IsActive', String(editing ? entity.active : false));
  form.append('LogoSameAsOrganization', String(entity.useOrganizationBranding));
  if (!editing && !entity.useOrganizationBranding && entity.logo) form.append('Logo', entity.logo);
  return form;
}

export function validateCreateEntityResponse(data) {
  const message = data?.Message ?? data?.title;
  const icon = data?.Icon ?? data?.logo;
  if (typeof message !== 'string' || !message.trim()) {
    throw new Error('Entity creation was not confirmed. Check the entity list before retrying.');
  }
  if (icon === 'error') throw new Error(message);
  if (icon !== 'success') {
    throw new Error('Entity creation was not confirmed. Check the entity list before retrying.');
  }
  return message;
}

export function mapUpdateEntityRequest(entity) {
  if (!entity.encryptedId) throw new Error('Load entity details before updating.');
  return mapCreateEntityRequest(entity);
}

export function mapDeleteEntityRequest() {
  throw new Error('Entity deletion is not implemented.');
}
