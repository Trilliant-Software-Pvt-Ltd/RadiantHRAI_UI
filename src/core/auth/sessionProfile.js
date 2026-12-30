import { logApplicationError } from '@/core/logging/logger';

function readSessionProfile() {
  return {
    employeeId: window.sessionStorage.getItem('EmployeeID'),
    name: window.sessionStorage.getItem('EmployeeName'),
    sourceId: window.sessionStorage.getItem('SourceID'),
  };
}

function readStoredNavigation(employeeId) {
  try {
    const stored = JSON.parse(window.sessionStorage.getItem('Navigation'));
    return stored?.employeeId === employeeId ? stored : null;
  } catch {
    return null;
  }
}

// The restored session may omit the role and menus returned at sign-in.
export function getSessionNavigation(user) {
  const stored = readStoredNavigation(user?.employeeId);
  return {
    roleId: user?.roleId ?? stored?.roleId ?? null,
    menus: user?.menus ?? stored?.menus ?? [],
  };
}

export function clearSessionProfile() {
  try {
    for (const key of ['EmployeeID', 'EmployeeName', 'SourceID', 'Navigation']) {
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
    const { roleId, menus } = restore
      ? getSessionNavigation(user)
      : { roleId: user.roleId, menus: user.menus };
    for (const key of ['EmployeeID', 'EmployeeName', 'SourceID', 'Navigation']) {
      window.sessionStorage.removeItem(key);
    }
    if (roleId != null || menus?.length) {
      window.sessionStorage.setItem(
        'Navigation',
        JSON.stringify({ employeeId: user.employeeId, roleId, menus }),
      );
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
