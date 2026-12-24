import { logApplicationError } from '@/core/logging/logger';

function readSessionProfile() {
  return {
    employeeId: window.sessionStorage.getItem('EmployeeID'),
    name: window.sessionStorage.getItem('EmployeeName'),
    sourceId: window.sessionStorage.getItem('SourceID'),
  };
}

export function clearSessionProfile() {
  try {
    for (const key of ['EmployeeID', 'EmployeeName', 'SourceID']) {
      window.sessionStorage.removeItem(key);
    }
  } catch {
    logApplicationError({
      operation: 'clearSessionProfile',
      code: 'SESSION_PROFILE_STORAGE_FAILED',
    });
  }
}

export function storeSessionProfile(user, { restore = false } = {}) {
  try {
    if (
      typeof user?.employeeId !== 'number' ||
      !Number.isFinite(user.employeeId) ||
      typeof user.name !== 'string' ||
      !user.name.trim()
    ) {
      throw new Error('Invalid session profile.');
    }
    let sourceId = user.sourceId;
    if (restore && sourceId == null) {
      const stored = readSessionProfile();
      if (stored.employeeId === String(user.employeeId) && stored.name === user.name) {
        sourceId = stored.sourceId;
      }
    }
    if (sourceId != null && (typeof sourceId !== 'string' || !sourceId.trim())) {
      throw new Error('Invalid session source.');
    }
    for (const key of ['EmployeeID', 'EmployeeName', 'SourceID']) {
      window.sessionStorage.removeItem(key);
    }
    window.sessionStorage.setItem('EmployeeID', String(user.employeeId));
    window.sessionStorage.setItem('EmployeeName', user.name);
    if (sourceId != null) window.sessionStorage.setItem('SourceID', sourceId);
  } catch {
    clearSessionProfile();
    logApplicationError({
      operation: 'storeSessionProfile',
      code: 'SESSION_PROFILE_STORAGE_FAILED',
    });
  }
}

export function getSessionAuditFields(user) {
  let stored;
  try {
    stored = readSessionProfile();
  } catch {
    throw new Error('Session storage is unavailable. Enable it and sign in again before saving.');
  }
  if (
    typeof user?.employeeId !== 'number' ||
    !Number.isFinite(user.employeeId) ||
    typeof user.name !== 'string' ||
    !user.name.trim() ||
    stored.employeeId !== String(user.employeeId) ||
    stored.name !== user.name ||
    typeof stored.sourceId !== 'string' ||
    !stored.sourceId.trim() ||
    (user.sourceId != null && stored.sourceId !== user.sourceId)
  ) {
    throw new Error(
      'Your saved session profile is missing or outdated. Sign in again before saving.',
    );
  }
  return { createdByUser: stored.name, sourceId: stored.sourceId };
}
