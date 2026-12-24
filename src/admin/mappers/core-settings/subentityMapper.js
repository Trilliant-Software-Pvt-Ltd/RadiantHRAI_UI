import {
  mapChildUnitRecord,
  mapChildUnitRequest,
} from '@/admin/mappers/core-settings/coresettingMapper';

const fields = {
  encryptedId: 'RDHR0000IIIID_Encrypted',
  name: 'RDHR0000IIIName',
  code: 'RDHR0000IIICode',
};

export function mapSubEntityRecord(data, scope) {
  return mapChildUnitRecord(data, scope, fields);
}

export function mapSaveSubEntityRequest(unit) {
  return mapChildUnitRequest(unit, fields);
}
