import { useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Icon } from '@iconify/react';
import gridIcon from '@iconify-icons/lucide/layout-grid';
import {
  useRoleModules,
  useRoleModuleScreens,
  useSaveModuleAccess,
} from '@/admin/feature/authorization/hooks/useModuleAccess';
import { tenantQueryKey } from '@/core/tenant/queryKeys';
import { Checkbox } from '@/shared/components/forms/Checkbox';
import { Button } from '@/shared/components/ui/Button';
import { useToast } from '@/shared/components/feedback/ToastContext';

export function ModuleAccess({ roleId, active }) {
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  const [selectedModules, setSelectedModules] = useState({});
  const [drafts, setDrafts] = useState({});
  const [saveError, setSaveError] = useState(null);
  const [busy, setBusy] = useState(false);
  const saving = useRef(false);
  const modules = useRoleModules(roleId, active);
  const roleKey = JSON.stringify(tenantQueryKey('role-modules', [roleId]));
  const module =
    (modules.data ?? []).find((item) => item.id === selectedModules[roleKey]) ?? modules.data?.[0];
  const moduleId = module?.id;
  const screens = useRoleModuleScreens(roleId, moduleId, active && !modules.isError);
  const save = useSaveModuleAccess();
  const screenKey = tenantQueryKey('role-module-screens', [roleId, moduleId]);
  const draftKey = JSON.stringify(screenKey);
  const selected =
    drafts[draftKey] ?? (screens.data ?? []).filter((item) => item.assigned).map((item) => item.id);
  const disabled = busy || modules.isFetching || screens.isFetching;
  const selectionOutdated =
    screens.data && selected.some((id) => !screens.data.some((item) => item.id === id));

  const changeScreen = (id, checked) => {
    setSaveError(null);
    setDrafts((current) => ({
      ...current,
      [draftKey]: checked ? [...selected, id] : selected.filter((item) => item !== id),
    }));
  };

  const saveChanges = async () => {
    if (saving.current || !module || !screens.data || screens.isError || selectionOutdated) return;
    saving.current = true;
    setBusy(true);
    setSaveError(null);
    const request = { roleId, moduleId, screenIds: selected };
    const moduleKey = tenantQueryKey('role-modules', [roleId]);
    let message;
    try {
      message = await save.mutateAsync(request);
    } catch (error) {
      setSaveError({ key: draftKey, message: error.message });
      saving.current = false;
      setBusy(false);
      return;
    }
    setDrafts((current) => {
      const next = { ...current };
      delete next[draftKey];
      return next;
    });
    // Refreshes the left submenu without waiting for a page reload.
    queryClient.invalidateQueries({ queryKey: tenantQueryKey('sub-menus') });
    try {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: moduleKey, exact: true }, { throwOnError: true }),
        queryClient.invalidateQueries({ queryKey: screenKey, exact: true }, { throwOnError: true }),
      ]);
      showToast({ type: 'success', title: message });
    } catch {
      showToast({
        type: 'error',
        title: 'Access saved, but the list could not be refreshed',
        description: `${message} Retry loading access before making further changes.`,
      });
    } finally {
      saving.current = false;
      setBusy(false);
    }
  };

  const renderScreens = (items) =>
    items.map((item) => (
      <Checkbox
        key={item.id}
        label={item.title}
        checked={selected.includes(item.id)}
        disabled={disabled}
        onChange={(event) => changeScreen(item.id, event.target.checked)}
      />
    ));

  return (
    <>
      {modules.isLoading ? <p role="status">Loading modules...</p> : null}
      {modules.isError ? (
        <div role="alert">
          <p>{modules.error.message}</p>
          <Button variant="secondary" onClick={() => modules.refetch()}>
            Retry modules
          </Button>
        </div>
      ) : null}
      {!modules.isLoading && !modules.isError && !modules.data?.length ? (
        <p>No modules found.</p>
      ) : null}
      {!modules.isError && module ? (
        <>
          <div className="role-access__modules">
            <nav className="role-access__module-list" aria-label="Modules">
              {modules.data.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={item.id === moduleId ? 'is-active' : undefined}
                  aria-current={item.id === moduleId ? 'true' : undefined}
                  disabled={busy}
                  onClick={() =>
                    setSelectedModules((current) => ({ ...current, [roleKey]: item.id }))
                  }
                >
                  <Icon icon={gridIcon} aria-hidden="true" />
                  <span>{item.name}</span>
                  <small aria-label={`${item.count} total and assigned screens`}>
                    {item.count}
                  </small>
                </button>
              ))}
            </nav>
            <section className="role-access__module-detail" aria-label={`${module.name} access`}>
              <div className="role-access__module-heading">
                <span className="role-access__icon">
                  <Icon icon={gridIcon} aria-hidden="true" />
                </span>
                <div>
                  <h3>{module.name}</h3>
                  <p>Manage access for this role.</p>
                </div>
              </div>
              {screens.isLoading ? <p role="status">Loading screens...</p> : null}
              {screens.isError ? (
                <div role="alert">
                  <p>{screens.error.message}</p>
                  <Button variant="secondary" onClick={() => screens.refetch()}>
                    Retry screens
                  </Button>
                </div>
              ) : null}
              {!screens.isError && screens.data ? (
                <>
                  <div className="role-access__permission-group">
                    <div className="role-access__group-heading">
                      <div>
                        <h4>Menu Permissions</h4>
                      </div>
                    </div>
                    <div className="role-access__screen-list">
                      {renderScreens(screens.data.filter((item) => item.type === 'Menu'))}
                    </div>
                  </div>
                  <div className="role-access__permission-group">
                    <div className="role-access__group-heading">
                      <div>
                        <h4>Sub Modules / Forms</h4>
                      </div>
                    </div>
                    <div className="role-access__screen-list">
                      {renderScreens(screens.data.filter((item) => item.type !== 'Menu'))}
                    </div>
                  </div>
                  {!screens.data.length ? <p>No screens found.</p> : null}
                  <p className="role-access__info">
                    {selected.length} of {screens.data.length} screens selected.
                  </p>
                </>
              ) : null}
              {saveError?.key === draftKey ? <p role="alert">{saveError.message}</p> : null}
              {selectionOutdated ? (
                <p role="alert">The screen list changed. Discard these selections and try again.</p>
              ) : null}
            </section>
          </div>
          <footer className="role-access__footer">
            <span>
              {screens.isError
                ? 'Screen access unavailable'
                : screens.isLoading
                  ? 'Loading screen access...'
                  : drafts[draftKey]
                    ? 'Unsaved changes'
                    : 'Access is up to date'}
            </span>
            <div>
              {drafts[draftKey] ? (
                <Button
                  variant="secondary"
                  size="small"
                  disabled={disabled}
                  onClick={() => {
                    setDrafts((current) => {
                      const next = { ...current };
                      delete next[draftKey];
                      return next;
                    });
                    setSaveError(null);
                  }}
                >
                  Discard
                </Button>
              ) : null}
              <Button
                size="small"
                disabled={
                  !drafts[draftKey] ||
                  !screens.data ||
                  disabled ||
                  screens.isError ||
                  selectionOutdated
                }
                onClick={saveChanges}
              >
                Save Changes
              </Button>
            </div>
          </footer>
        </>
      ) : null}
    </>
  );
}
