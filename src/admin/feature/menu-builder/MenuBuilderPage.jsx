import { useRef, useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Icon } from '@iconify/react';
import gitBranchIcon from '@iconify-icons/lucide/git-branch';
import folderTreeIcon from '@iconify-icons/lucide/folder-tree';
import folderIcon from '@iconify-icons/lucide/folder';
import fileTextIcon from '@iconify-icons/lucide/file-text';
import plusIcon from '@iconify-icons/lucide/plus';
import refreshIcon from '@iconify-icons/lucide/refresh-cw';
import { Checkbox } from '@/shared/components/forms/Checkbox';
import { Select } from '@/shared/components/forms/Select';
import { TextInput } from '@/shared/components/forms/TextInput';
import { Button } from '@/shared/components/ui/Button';
import { useMenuBuilder } from '@/admin/feature/menu-builder/useMenuBuilder';
import { useAuthStore } from '@/core/auth/authStore';
import { useTenantStore } from '@/core/tenant/tenantStore';
import { tenantQueryKey } from '@/core/tenant/queryKeys';
import './menu-builder.css';

const wholeNumber = (minimum) =>
  z
    .string()
    .trim()
    .regex(/^\d+$/, 'Enter a whole number.')
    .refine((value) => Number.isSafeInteger(Number(value)) && Number(value) >= minimum, {
      message: `Enter a whole number of at least ${minimum}.`,
    });

const schema = z.object({
  moduleId: wholeNumber(1),
  title: z.string().trim().min(1, 'Enter a screen title.').max(150),
  formType: z.enum(['Menu', 'Form', 'SubForm', 'InnerSubForm']),
  screenType: z.enum(['Admin', 'Operation']),
  parentId: z.string(),
  sequence: wholeNumber(0),
  projectName: z.string().trim().max(150),
  route: z.string().trim().min(1, 'Enter a screen route.').max(300),
  icon: z.string().trim().max(100),
  sideMenu: z.boolean(),
  mobileApp: z.boolean(),
});

const defaults = {
  moduleId: '',
  title: '',
  formType: 'Menu',
  screenType: 'Admin',
  parentId: '0',
  sequence: '0',
  projectName: '',
  route: '',
  icon: 'fa fa-folder',
  sideMenu: true,
  mobileApp: false,
};

const categories = [
  { value: 'Menu', label: 'Menu' },
  { value: 'Form', label: 'Form' },
  { value: 'SubForm', label: 'Subform' },
  { value: 'InnerSubForm', label: 'Inner subform' },
];

function getNextScreenId(screens) {
  const maxId = screens.reduce((max, screen) => Math.max(max, Number(screen.screenId)), 0);
  return maxId < Number.MAX_SAFE_INTEGER ? maxId + 1 : null;
}

function buildHierarchy(items) {
  const sorted = [...items].sort((a, b) => a.sequence - b.sequence);
  const ids = new Set(sorted.map((item) => item.screenId));
  const seen = new Set();
  function node(item) {
    seen.add(item.screenId);
    return {
      ...item,
      children:
        item.screenId === '0'
          ? []
          : sorted
              .filter((child) => child.parentId === item.screenId && !seen.has(child.screenId))
              .map((child) => (seen.has(child.screenId) ? null : node(child)))
              .filter(Boolean),
    };
  }
  const roots = sorted
    .filter((item) => item.parentId === '0' || !ids.has(item.parentId))
    .map((item) => (seen.has(item.screenId) ? null : node(item)))
    .filter(Boolean);
  for (const item of sorted) {
    if (!seen.has(item.screenId)) roots.push(node(item));
  }
  return roots;
}

function Hierarchy({ items }) {
  if (!items.length) return null;
  return (
    <ul className="menu-builder__tree">
      {items.map((item) => (
        <li key={item.screenId}>
          <div className="menu-builder__tree-item">
            <span className="menu-builder__tree-icon" aria-hidden="true">
              <Icon icon={item.children.length ? folderIcon : fileTextIcon} />
            </span>
            <div className="menu-builder__tree-content">
              <div className="menu-builder__tree-heading">
                <strong>{item.title}</strong>
                <span className="menu-builder__type">
                  {categories.find((category) => category.value === item.formType)?.label ??
                    item.formType}
                </span>
              </div>
              <div className="menu-builder__tree-meta">
                <span>ID {item.screenId}</span>
                <small>{item.route}</small>
              </div>
            </div>
          </div>
          <Hierarchy items={item.children} />
        </li>
      ))}
    </ul>
  );
}

export default function MenuBuilderPage() {
  useAuthStore((state) => state.sessionGeneration);
  useTenantStore((state) => state.tenantId);
  const scope = JSON.stringify(tenantQueryKey('menu-builder'));
  return <MenuBuilder key={scope} scope={scope} />;
}

function MenuBuilder({ scope }) {
  const [notice, setNotice] = useState('');
  const [saveError, setSaveError] = useState('');
  const [saving, setSaving] = useState(false);
  const [requiresRefresh, setRequiresRefresh] = useState(false);
  const inFlight = useRef(false);
  const { modules, screens: screensQuery, create } = useMenuBuilder();
  const screens = screensQuery.data ?? [];
  const nextScreenId = screensQuery.data ? getNextScreenId(screens) : null;
  const moduleList = modules.data ?? [];
  const {
    control,
    register,
    handleSubmit,
    reset,
    setError,
    setValue,
    formState: { errors },
  } = useForm({ resolver: zodResolver(schema), defaultValues: defaults });
  const moduleId = useWatch({ control, name: 'moduleId' });
  const parentId = useWatch({ control, name: 'parentId' });
  const normalizedModule = /^\d+$/.test(moduleId.trim()) ? String(Number(moduleId)) : '';
  const moduleScreens = screens.filter(
    (screen) => screen.moduleId === normalizedModule && !screen.deactivated,
  );
  const selectedModule = moduleList.find((module) => module.id === normalizedModule);
  const activeScreens = screens.filter((screen) => !screen.deactivated);
  const zeroIdScreens = activeScreens.filter((screen) => screen.screenId === '0');
  const unassignedScreens =
    modules.isPending || modules.isError
      ? []
      : activeScreens.filter(
          (screen) => !moduleList.some((module) => module.id === screen.moduleId),
        );
  const unavailable =
    modules.isPending ||
    screensQuery.isPending ||
    modules.isError ||
    screensQuery.isError ||
    requiresRefresh ||
    modules.isFetching ||
    screensQuery.isFetching ||
    (screensQuery.isSuccess && nextScreenId === null);

  function selectParent(value) {
    setValue('parentId', value);
    const siblings = moduleScreens.filter((screen) => screen.parentId === value);
    const nextSequence =
      value === '0'
        ? 0
        : siblings.reduce((max, screen) => Math.max(max, Number(screen.sequence)), 0) + 1;
    setValue('sequence', String(nextSequence), { shouldValidate: true });
  }

  async function submit(values) {
    setNotice('');
    setSaveError('');
    const module = String(Number(values.moduleId));
    if (!moduleList.some((item) => item.id === module)) {
      setError('moduleId', { message: 'Select a valid module.' });
      return;
    }
    if (
      values.parentId !== '0' &&
      !moduleScreens.some((screen) => screen.screenId === values.parentId)
    ) {
      setError('parentId', { message: 'Select a parent from this module.' });
      return;
    }
    if (inFlight.current || unavailable) return;
    inFlight.current = true;
    setSaving(true);
    let submitted = false;
    try {
      const latest = await screensQuery.refetch();
      if (JSON.stringify(tenantQueryKey('menu-builder')) !== scope) return;
      if (latest.isError || !latest.data) {
        setSaveError('Unable to refresh screen IDs. No screen was created; refresh and try again.');
        setRequiresRefresh(true);
        return;
      }
      const id = getNextScreenId(latest.data);
      if (id === null) {
        setSaveError(
          'Cannot generate a screen ID because the maximum supported ID has been reached.',
        );
        setRequiresRefresh(true);
        return;
      }
      if (
        values.parentId !== '0' &&
        !latest.data.some(
          (screen) =>
            screen.screenId === values.parentId &&
            screen.moduleId === module &&
            !screen.deactivated,
        )
      ) {
        setError('parentId', {
          message: 'The selected parent is no longer available. Select another.',
        });
        return;
      }
      submitted = true;
      await create.mutateAsync({ ...values, screenId: String(id) });
      if (JSON.stringify(tenantQueryKey('menu-builder')) !== scope) return;
      setNotice(`${values.title} saved successfully.`);
      reset({ ...defaults, moduleId: module, projectName: values.projectName });
      await screensQuery.refetch();
    } catch (error) {
      if (JSON.stringify(tenantQueryKey('menu-builder')) !== scope) return;
      setSaveError(
        submitted
          ? `${error?.message || 'Unable to save the screen.'} The screen may have been saved; refresh before retrying.`
          : 'Unable to refresh screen IDs. No screen was created; refresh and try again.',
      );
      setRequiresRefresh(true);
    } finally {
      inFlight.current = false;
      setSaving(false);
    }
  }

  return (
    <div className="menu-builder">
      <header className="menu-builder__header">
        <p className="menu-builder__eyebrow">Administration / Screen configuration</p>
        <div className="menu-builder__heading">
          <span className="menu-builder__heading-icon" aria-hidden="true">
            <Icon icon={gitBranchIcon} />
          </span>
          <div>
            <h1>Screen Hierarchy Builder</h1>
            <p>Configure menus, forms, and nested screens in one place.</p>
          </div>
        </div>
      </header>
      {notice ? (
        <p role="status" className="menu-builder__success">
          {notice}
        </p>
      ) : null}
      {zeroIdScreens.length ? (
        <p role="status" className="menu-builder__notice">
          A screen has ID 0. It cannot be selected as a parent because 0 represents the root level.
          Correct the record in screen configuration if needed.
        </p>
      ) : null}
      {saveError ? (
        <div role="alert" className="menu-builder__error">
          <p>{saveError}</p>
          <Button
            variant="secondary"
            disabled={screensQuery.isFetching}
            onClick={async () => {
              const result = await screensQuery.refetch();
              if (!result.isError) {
                setRequiresRefresh(false);
                setSaveError('');
              }
            }}
          >
            Refresh hierarchy
          </Button>
        </div>
      ) : null}
      {modules.isError || screensQuery.isError ? (
        <div role="alert" className="menu-builder__error">
          <p>
            {modules.isError ? `Unable to load modules: ${modules.error.message}` : null}
            {screensQuery.isError
              ? ` Unable to load screen hierarchy: ${screensQuery.error.message}`
              : null}
          </p>
          <Button
            variant="secondary"
            onClick={() => {
              if (modules.isError) modules.refetch();
              if (screensQuery.isError) screensQuery.refetch();
            }}
          >
            Retry loading
          </Button>
        </div>
      ) : null}
      <div className="menu-builder__workspace">
        <section className="menu-builder__panel">
          <div className="menu-builder__panel-header">
            <div className="menu-builder__panel-title">
              <span className="menu-builder__panel-icon" aria-hidden="true">
                <Icon icon={plusIcon} />
              </span>
              <div>
                <h2>Create screen</h2>
                <p>Add a menu or screen to the hierarchy.</p>
              </div>
            </div>
            <span className="menu-builder__required-note">
              <span aria-hidden="true">*</span> Required fields
            </span>
          </div>
          {modules.isPending ? <p role="status">Loading modules...</p> : null}
          <form
            onSubmit={(event) =>
              handleSubmit(submit, () => {
                setNotice('');
              })(event)
            }
            noValidate
            className="menu-builder__form"
          >
            <fieldset className="menu-builder__fields" disabled={unavailable || saving}>
              <div className="menu-builder__section-heading">
                <span aria-hidden="true">01</span>
                <div>
                  <h3>Screen details</h3>
                  <p>Identify the screen and choose its category.</p>
                </div>
              </div>
              <div className="menu-builder__grid">
                <TextInput
                  label="Screen ID"
                  type="number"
                  required
                  readOnly
                  value={nextScreenId ?? ''}
                  hint="Assigned automatically from the highest existing screen ID."
                  error={
                    screensQuery.isSuccess && nextScreenId === null
                      ? 'Cannot generate a screen ID because the maximum supported ID has been reached.'
                      : undefined
                  }
                />
                <Controller
                  name="moduleId"
                  control={control}
                  render={({ field }) => (
                    <Select
                      {...field}
                      label="Module"
                      required
                      placeholder="Select module"
                      error={errors.moduleId?.message}
                      options={moduleList.map((item) => ({ value: item.id, label: item.name }))}
                      onChange={(value) => {
                        field.onChange(value);
                        setValue('parentId', '0');
                        setValue('sequence', '0');
                        setValue(
                          'projectName',
                          moduleList.find((item) => item.id === value)?.name ?? '',
                        );
                      }}
                    />
                  )}
                />
              </div>
              <TextInput
                label="Screen title"
                required
                maxLength={150}
                error={errors.title?.message}
                {...register('title')}
              />
              <div className="menu-builder__grid">
                <Controller
                  name="formType"
                  control={control}
                  render={({ field }) => (
                    <Select
                      {...field}
                      label="Screen category"
                      options={categories}
                      placeholder=""
                      onChange={(value) => {
                        field.onChange(value);
                        setValue('sideMenu', value === 'Menu');
                      }}
                    />
                  )}
                />
                <Controller
                  name="screenType"
                  control={control}
                  render={({ field }) => (
                    <Select
                      {...field}
                      label="Screen access"
                      placeholder=""
                      options={[
                        { value: 'Admin', label: 'Admin' },
                        { value: 'Operation', label: 'Operation' },
                      ]}
                    />
                  )}
                />
              </div>
              <div className="menu-builder__section-heading">
                <span aria-hidden="true">02</span>
                <div>
                  <h3>Hierarchy &amp; routing</h3>
                  <p>Choose where the screen belongs and where it leads.</p>
                </div>
              </div>
              <Controller
                name="parentId"
                control={control}
                render={({ field }) => (
                  <Select
                    {...field}
                    label="Parent screen"
                    placeholder=""
                    error={errors.parentId?.message}
                    onChange={selectParent}
                    options={[
                      { value: '0', label: 'Root level - no parent' },
                      ...moduleScreens
                        .filter((screen) => screen.screenId !== '0')
                        .map((screen) => ({
                          value: screen.screenId,
                          label: `${screen.title} (ID: ${screen.screenId})`,
                        })),
                    ]}
                  />
                )}
              />
              <div className="menu-builder__grid">
                <TextInput
                  label="Display sequence"
                  type="number"
                  min="0"
                  step="1"
                  required
                  hint={
                    parentId === '0'
                      ? 'Display order for this root screen.'
                      : 'Order among screens with the same parent.'
                  }
                  error={errors.sequence?.message}
                  {...register('sequence')}
                />
                <TextInput
                  label="Project name"
                  maxLength={150}
                  error={errors.projectName?.message}
                  {...register('projectName')}
                />
              </div>
              <TextInput
                label="Screen route / path"
                required
                maxLength={300}
                placeholder="/example"
                error={errors.route?.message}
                {...register('route')}
              />
              <TextInput
                label="Icon class"
                maxLength={100}
                error={errors.icon?.message}
                {...register('icon')}
              />
              <div className="menu-builder__section-heading">
                <span aria-hidden="true">03</span>
                <div>
                  <h3>Display options</h3>
                  <p>Choose where this screen should be available.</p>
                </div>
              </div>
              <div className="menu-builder__choices">
                <div className="menu-builder__choice">
                  <Checkbox label="Display as side menu" {...register('sideMenu')} />
                  <p>Show this item in the side navigation.</p>
                </div>
                <div className="menu-builder__choice">
                  <Checkbox label="Mobile app" {...register('mobileApp')} />
                  <p>Make this screen available for the app.</p>
                </div>
              </div>
              <div className="menu-builder__actions">
                <Button
                  variant="secondary"
                  onClick={() => {
                    reset(defaults);
                    setNotice('');
                  }}
                >
                  Reset
                </Button>
                <Button type="submit" loading={saving} icon={<Icon icon={plusIcon} />}>
                  Create screen
                </Button>
              </div>
            </fieldset>
          </form>
        </section>
        <section className="menu-builder__panel" aria-labelledby="preview-heading">
          <div className="menu-builder__panel-header">
            <div className="menu-builder__panel-title">
              <span className="menu-builder__panel-icon" aria-hidden="true">
                <Icon icon={folderTreeIcon} />
              </span>
              <div>
                <h2 id="preview-heading">Screen hierarchy</h2>
                <p>Screens in the selected module.</p>
              </div>
            </div>
            {!saveError ? (
              <Button
                size="small"
                variant="secondary"
                icon={<Icon icon={refreshIcon} />}
                onClick={() => screensQuery.refetch()}
                disabled={screensQuery.isFetching || saving}
              >
                Refresh hierarchy
              </Button>
            ) : null}
          </div>
          <div className="menu-builder__hierarchy">
            {selectedModule && !screensQuery.isError && !screensQuery.isPending ? (
              <div className="menu-builder__hierarchy-summary">
                <div>
                  <span>SELECTED MODULE</span>
                  <strong>{selectedModule.name}</strong>
                </div>
                <span className="menu-builder__count">
                  {moduleScreens.length} {moduleScreens.length === 1 ? 'screen' : 'screens'}
                </span>
              </div>
            ) : null}
            {screensQuery.isPending ? (
              <div className="menu-builder__empty" role="status">
                Loading screen hierarchy...
              </div>
            ) : screensQuery.isError ? (
              <div className="menu-builder__empty">Screen hierarchy is unavailable.</div>
            ) : moduleScreens.length ? (
              <div
                className="menu-builder__hierarchy-list"
                tabIndex={0}
                aria-label="Screen hierarchy list"
              >
                <Hierarchy items={buildHierarchy(moduleScreens)} />
              </div>
            ) : (
              <div className="menu-builder__empty">
                <span className="menu-builder__empty-icon" aria-hidden="true">
                  <Icon icon={folderTreeIcon} />
                </span>
                <strong>{selectedModule ? 'No screens yet' : 'Choose a module'}</strong>
                <span>
                  {selectedModule
                    ? 'New screens for this module will appear here.'
                    : 'Select a module to view its screen hierarchy.'}
                </span>
              </div>
            )}
          </div>
          {unassignedScreens.length ? (
            <section
              className="menu-builder__unassigned"
              aria-labelledby="unassigned-screens-heading"
            >
              <h3 id="unassigned-screens-heading">Screens without a matching module</h3>
              <p>These records do not appear in a module hierarchy. Check their module IDs.</p>
              <ul className="menu-builder__tree">
                {unassignedScreens.map((screen) => (
                  <li key={screen.screenId} className="menu-builder__tree-item">
                    <strong>{screen.title}</strong>
                    <span>
                      Screen ID {screen.screenId} · Module ID {screen.moduleId}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </section>
      </div>
    </div>
  );
}
