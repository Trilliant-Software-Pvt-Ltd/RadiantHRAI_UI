import {
  mapChildUnitRecord,
  mapChildUnitRequest,
} from '@/admin/mappers/core-settings/coresettingMapper';

const fields = {
  encryptedId: 'RDHR0000IVID_Encrypted',
  name: 'RDHR0000IVName',
  code: 'CellCode',
};

export function mapCellRecord(data, scope) {
  const record = mapChildUnitRecord(data, scope, fields);
  if (
    (scope.subEntityId !== null &&
      (typeof scope.subEntityId !== 'number' || !Number.isFinite(scope.subEntityId))) ||
    (data.RDHR0000IIIID !== null &&
      (typeof data.RDHR0000IIIID !== 'number' ||
        !Number.isFinite(data.RDHR0000IIIID) ||
        data.RDHR0000IIIID !== scope.subEntityId))
  ) {
    throw new Error('Invalid cell details response or mismatched parent sub-entity.');
  }
  return { ...record, subEntityId: data.RDHR0000IIIID };
}

export function mapSaveCellRequest(unit) {
  if (
    unit.subEntityId !== null &&
    (typeof unit.subEntityId !== 'number' || !Number.isFinite(unit.subEntityId))
  ) {
    throw new Error('Select a valid parent sub-entity before saving a cell.');
  }
  return { ...mapChildUnitRequest(unit, fields), RDHR0000IIIID: unit.subEntityId };
}
