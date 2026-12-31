import { useId, useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Select } from '@/shared/components/forms/Select';
import { SearchInput } from '@/shared/components/forms/SearchInput';
import { TextInput } from '@/shared/components/forms/TextInput';
import { Textarea } from '@/shared/components/forms/Textarea';
import { ToggleSwitch } from '@/shared/components/forms/ToggleSwitch';
import { Button } from '@/shared/components/ui/Button';
import { StickySidebar } from '@/shared/components/ui/StickySidebar';
import { PageHeader } from '@/shared/components/ui/PageHeader';
import { Drawer } from '@/shared/components/dialogs/Drawer';
import { ConfirmationDialog } from '@/shared/components/dialogs/ConfirmationDialog';
import { useToast } from '@/shared/components/feedback/ToastContext';
import { Icon } from '@iconify/react';
import plus from '@iconify-icons/lucide/plus';
import trash2 from '@iconify-icons/lucide/trash-2';
import { SetupProgress } from '@/admin/feature/core-settings/components/SetupProgress';
import { GradesSection } from '@/admin/feature/core-settings/components/GradesSection';
import { PencilIcon } from '@/admin/feature/core-settings/components/PencilIcon';
import { useGradePreview } from '@/admin/feature/core-settings/hooks/useGradePreview';
import { useDropdown } from '@/admin/feature/common/hooks/useDropdown';
import {
  useCreateDesignation,
  useDeleteDesignation,
  useDesignationList,
} from '@/admin/feature/core-settings/hooks/useDesignationCreate';
import {
  designationCreateSchema,
  designationEditSchema,
} from '@/admin/validations/core-settings/designationCreateSchema';

function formatIndianCurrency(value) {
  const digits = String(value).replace(/\D/g, '');
  if (!digits) return '';

  const lastThree = digits.slice(-3);
  const leadingDigits = digits.slice(0, -3);
  if (!leadingDigits) return lastThree;

  return `${leadingDigits.replace(/\B(?=(\d{2})+(?!\d))/g, ',')},${lastThree}`;
}

function handleCurrencyChange(fieldOnChange, event) {
  const formattedValue = formatIndianCurrency(event.currentTarget.value);
  event.currentTarget.value = formattedValue;
  fieldOnChange(event);
}

function getDesignationDefaults(designation, isNew) {
  const currency = (value) => (value == null ? '' : formatIndianCurrency(value));
  return {
    name: designation.name ?? '',
    code: designation.code ?? '',
    department: designation.departmentId == null ? '' : String(designation.departmentId),
    level: designation.gradeId == null ? '' : String(designation.gradeId),
    minimum: currency(designation.minimum),
    maximum: currency(designation.maximum),
    eligibilityEnabled: isNew ? true : designation.eligibilityEnabled,
    minimumAge: designation.minimumAge ?? '',
    maximumAge: designation.maximumAge ?? '',
    minimumExperience: designation.minimumExperience ?? '',
    maximumExperience: designation.maximumExperience ?? '',
    hiringBudgetMinimum: currency(designation.hiringBudgetMinimum),
    hiringBudgetMaximum: currency(designation.hiringBudgetMaximum),
    referralBonus: currency(designation.referralBonus),
    referralLimit: designation.referralLimit ?? '',
    responsibilities: designation.responsibilities ?? '',
  };
}

function RangeField({
  label,
  minimumName,
  maximumName,
  register,
  type = 'number',
  prefix,
  suffix,
  currency = false,
  helper,
  error,
  minimumError,
  maximumError,
  disabled = false,
  className = '',
}) {
  const id = useId();
  const helperId = helper ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const minimumErrorId = minimumError ? `${id}-minimum-error` : undefined;
  const maximumErrorId = maximumError ? `${id}-maximum-error` : undefined;
  const renderControl = (name, end, fieldError, fieldErrorId) => {
    const field = register(name);

    return (
      <div className="core-range-input">
        {prefix ? <span aria-hidden="true">{prefix}</span> : null}
        <TextInput
          {...field}
          aria-label={`${label} ${end}`}
          inputMode={currency ? 'numeric' : type === 'text' ? 'numeric' : undefined}
          type={type}
          disabled={disabled}
          maxLength={currency ? 14 : undefined}
          onChange={
            currency ? (event) => handleCurrencyChange(field.onChange, event) : field.onChange
          }
          aria-invalid={Boolean(fieldError || error)}
          aria-describedby={
            [helperId, errorId, fieldErrorId].filter(Boolean).join(' ') || undefined
          }
        />
        {suffix ? <span>{suffix}</span> : null}
      </div>
    );
  };

  return (
    <div className={`core-range-field ${className}`.trim()}>
      <span className="field__label">{label}</span>
      <div className="core-range-field__controls">
        {renderControl(minimumName, 'minimum', minimumError, minimumErrorId)}
        <span className="core-range-field__separator">to</span>
        {renderControl(maximumName, 'maximum', maximumError, maximumErrorId)}
      </div>
      {helper ? (
        <p id={helperId} className="core-field-hint">
          {helper}
        </p>
      ) : null}
      {error ? (
        <p id={errorId} className="field__error">
          {error}
        </p>
      ) : null}
      {minimumError ? (
        <p id={minimumErrorId} className="field__error">
          {minimumError}
        </p>
      ) : null}
      {maximumError ? (
        <p id={maximumErrorId} className="field__error">
          {maximumError}
        </p>
      ) : null}
    </div>
  );
}

function DesignationEditor({
  designation,
  isNew = false,
  notice,
  onNotice,
  onCancel,
  save,
  busy,
  departments,
  gradeOptions,
}) {
  const { showToast } = useToast();
  const {
    register,
    control,
    handleSubmit,
    setError,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(isNew ? designationCreateSchema : designationEditSchema),
    defaultValues: getDesignationDefaults(designation, isNew),
  });
  const eligibilityEnabled = useWatch({ control, name: 'eligibilityEnabled' });
  const isBusy = busy || save.isPending;
  const optionsWithCurrent = (options, value, label) =>
    value && !options?.some((option) => option.value === String(value))
      ? [...(options ?? []), { value: String(value), label }]
      : (options ?? []);
  const departmentOptions = optionsWithCurrent(
    departments.data,
    designation.departmentId,
    `Department ID ${designation.departmentId}`,
  );
  const levelOptions = optionsWithCurrent(
    gradeOptions.data,
    designation.gradeId,
    designation.gradeName || `Grade ID ${designation.gradeId}`,
  );
  const onSubmit = handleSubmit((values) => {
    if (isBusy || departments.isError || gradeOptions.isError) return;
    let validSelection = true;
    for (const [field, options] of [
      ['department', departmentOptions],
      ['level', levelOptions],
    ]) {
      if (values[field] && !options?.some((option) => option.value === values[field])) {
        setError(field, { message: 'Select an available option.' });
        validSelection = false;
      }
    }
    if (!validSelection) return;
    save.mutate(
      { values, designation: isNew ? undefined : designation },
      {
        onSuccess: (message) => {
          showToast({ type: 'success', title: message });
          if (isNew) onCancel();
          else
            reset(
              getDesignationDefaults(
                { ...values, departmentId: values.department, gradeId: values.level },
                false,
              ),
            );
        },
        onError: (saveError) => {
          if (saveError.status === 400) {
            showToast({ type: 'error', title: saveError.message });
          }
        },
      },
    );
  });
  const referralBonusField = register('referralBonus');

  return (
    <form className="core-designation-form" onSubmit={onSubmit} noValidate>
      <section className="core-panel core-catalog-editor">
        <header className="core-panel__header">
          <div>
            <h2>Designation details</h2>
            <p>{isNew ? 'Enter the designation details.' : designation.name}</p>
          </div>
        </header>
        <div className="core-form-grid">
          <TextInput
            {...register('name')}
            label="Designation name"
            required
            disabled={isBusy}
            error={errors.name?.message}
          />
          <TextInput
            {...register('code')}
            label="Designation code"
            required={isNew}
            disabled={isBusy}
            hint="Short code for reports."
            error={errors.code?.message}
          />
          <Controller
            name="department"
            control={control}
            render={({ field }) => (
              <Select
                {...field}
                label="Department"
                disabled={isBusy || departments.isLoading || departments.isError}
                options={departmentOptions}
                required={isNew}
                error={errors.department?.message}
              />
            )}
          />
          <Controller
            name="level"
            control={control}
            render={({ field }) => (
              <Select
                {...field}
                label="Level (grade)"
                disabled={isBusy || gradeOptions.isLoading || gradeOptions.isError}
                options={levelOptions}
                required={isNew}
                error={errors.level?.message}
              />
            )}
          />
        </div>
        {departments.isError || gradeOptions.isError ? (
          <div className="core-inline-notice" role="alert">
            {departments.isError ? <p>{departments.error.message}</p> : null}
            {gradeOptions.isError ? <p>{gradeOptions.error.message}</p> : null}
            <Button
              variant="secondary"
              onClick={() => {
                if (departments.isError) departments.refetch();
                if (gradeOptions.isError) gradeOptions.refetch();
              }}
            >
              Retry dropdowns
            </Button>
          </div>
        ) : null}
        <RangeField
          label="Salary range (CTC per year)"
          minimumName="minimum"
          maximumName="maximum"
          register={register}
          type="text"
          prefix="₹"
          currency
          minimumError={errors.minimum?.message}
          maximumError={errors.maximum?.message}
          disabled={isBusy}
          className="core-designation-salary-range"
        />
        <div className="core-editor-section core-designation-responsibilities">
          <div className="core-editor-section__heading">
            <div>
              <h3>Key responsibilities</h3>
            </div>
            <Button
              variant="ai"
              size="small"
              onClick={() => onNotice('AI drafting is not connected in this preview.')}
              disabled={isBusy}
            >
              ✦ Draft with AI
            </Button>
          </div>
          <Textarea
            {...register('responsibilities')}
            aria-label="Key responsibilities"
            rows={4}
            disabled={isBusy}
          />
          <p className="core-field-hint">
            Shown on job posts and offer letters. Drafts use the name, level and department above.
          </p>
        </div>
      </section>
      <section className="core-panel core-designation-eligibility">
        <header className="core-panel__header">
          <div>
            <h2>Eligibility criteria</h2>
            <p>Rules checked when someone is hired or promoted.</p>
          </div>
          <Controller
            name="eligibilityEnabled"
            control={control}
            render={({ field }) => (
              <ToggleSwitch
                aria-label="Enable eligibility criteria"
                checked={field.value}
                onChange={(event) => field.onChange(event.target.checked)}
                disabled={isBusy}
              />
            )}
          />
        </header>
        {eligibilityEnabled ? (
          <div className="core-eligibility-grid">
            <RangeField
              label="Age"
              minimumName="minimumAge"
              maximumName="maximumAge"
              register={register}
              suffix="years"
              helper="Leave blank for no limit."
              minimumError={errors.minimumAge?.message}
              maximumError={errors.maximumAge?.message}
              disabled={isBusy}
              className="core-eligibility-field--age"
            />
            <RangeField
              label="Experience"
              minimumName="minimumExperience"
              maximumName="maximumExperience"
              register={register}
              suffix="years"
              minimumError={errors.minimumExperience?.message}
              maximumError={errors.maximumExperience?.message}
              disabled={isBusy}
              className="core-eligibility-field--experience"
            />
            <RangeField
              label="Hiring budget per position"
              minimumName="hiringBudgetMinimum"
              maximumName="hiringBudgetMaximum"
              register={register}
              type="text"
              prefix="₹"
              currency
              helper="Leave blank for no limit."
              minimumError={errors.hiringBudgetMinimum?.message}
              maximumError={errors.hiringBudgetMaximum?.message}
              disabled={isBusy}
              className="core-eligibility-field--budget"
            />
            <div className="core-range-field core-eligibility-field--bonus">
              <span className="field__label">Referral bonus</span>
              <div className="core-range-input">
                <span aria-hidden="true">₹</span>
                <TextInput
                  {...referralBonusField}
                  aria-label="Referral bonus"
                  type="text"
                  inputMode="numeric"
                  maxLength={14}
                  disabled={isBusy}
                  error={errors.referralBonus?.message}
                  onChange={(event) => handleCurrencyChange(referralBonusField.onChange, event)}
                />
              </div>
              <p className="core-field-hint">Paid to the employee who refers a hire.</p>
            </div>
            <div className="core-range-field core-eligibility-field--limit">
              <span className="field__label">Referral limit</span>
              <div className="core-range-input">
                <TextInput
                  {...register('referralLimit')}
                  aria-label="Referral limit"
                  type="number"
                  disabled={isBusy}
                  error={errors.referralLimit?.message}
                />
                <span>per year</span>
              </div>
              <p className="core-field-hint">Referral bonus one employee can earn per year.</p>
            </div>
          </div>
        ) : null}
      </section>
      {notice ? (
        <p className="core-inline-notice" role="status">
          {notice}
        </p>
      ) : null}
      {save.isError && save.error.status !== 400 ? (
        <p className="core-inline-notice" role="alert">
          {save.error.message}
        </p>
      ) : null}
      <footer className={isNew ? 'core-drawer-footer' : 'core-form-footer'}>
        <Button
          variant="secondary"
          onClick={
            isNew
              ? onCancel
              : () => {
                  save.reset();
                  reset(getDesignationDefaults(designation, false));
                }
          }
          disabled={isBusy}
        >
          {isNew ? 'Cancel' : 'Discard'}
        </Button>
        <Button
          type="submit"
          loading={isBusy}
          disabled={
            isBusy ||
            departments.isLoading ||
            gradeOptions.isLoading ||
            departments.isError ||
            gradeOptions.isError
          }
        >
          Save designation
        </Button>
      </footer>
    </form>
  );
}

export default function DesignationsPage() {
  const { grades, saveGrade } = useGradePreview();
  const { showToast } = useToast();
  const [selectedId, setSelectedId] = useState(null);
  const [query, setQuery] = useState('');
  const [creating, setCreating] = useState(false);
  const [deletingDesignation, setDeletingDesignation] = useState(null);
  const [notice, setNotice] = useState('');
  const save = useCreateDesignation();
  const remove = useDeleteDesignation();
  const list = useDesignationList();
  const departments = useDropdown('Department');
  const gradeOptions = useDropdown('Grade');
  const isBusy = save.isPending || remove.isPending;
  const designations = list.data ?? [];
  const selected = designations.find((item) => item.id === selectedId) ?? designations[0] ?? null;
  const grouped = new Map();
  for (const designation of designations) {
    const id = designation.gradeId;
    if (!grouped.has(id)) {
      grouped.set(id, {
        id,
        name: id === null ? 'Unassigned' : designation.gradeName,
        titles: [],
      });
    }
    const group = grouped.get(id);
    if (id !== null && !group.name && designation.gradeName) group.name = designation.gradeName;
    if (designation.name.toLowerCase().includes(query.trim().toLowerCase())) {
      group.titles.push(designation);
    }
  }
  const groups = [...grouped.values()]
    .filter((group) => group.titles.length)
    .map((group) => ({
      ...group,
      name:
        group.name ||
        gradeOptions.data?.find((grade) => grade.value === String(group.id))?.label ||
        `Grade ${group.id}`,
    }))
    .sort((a, b) => (a.id === null ? 1 : b.id === null ? -1 : 0));
  const openNewDesignation = () => {
    if (isBusy) return;
    save.reset();
    setCreating(true);
    setNotice('');
  };
  const confirmDeleteDesignation = () => {
    if (!deletingDesignation || isBusy) return;
    remove.mutate(deletingDesignation.id, {
      onSuccess: (message) => {
        if (selectedId === deletingDesignation.id || selected?.id === deletingDesignation.id) {
          setSelectedId(null);
          save.reset();
        }
        setDeletingDesignation(null);
        showToast({ type: 'success', title: message });
      },
    });
  };

  return (
    <section className="core-page core-page--designations">
      <SetupProgress
        step={4}
        icon="▣"
        previous={{ label: 'Grades', to: '/core-settings/grades' }}
      />
      <PageHeader
        title="Designations"
        description="Job titles grouped by level. Each one carries its pay range and hiring rules."
        actions={
          <>
            <Button
              variant="secondary"
              onClick={() => setNotice('Spreadsheet import is not connected in this preview.')}
            >
              Import
            </Button>
            <Button onClick={openNewDesignation} disabled={isBusy}>
              ＋ Add designation
            </Button>
          </>
        }
      />
      <div className="core-catalog-layout">
        <StickySidebar
          as="section"
          className="core-panel core-catalog-list"
          constrainToContent={Boolean(selected)}
        >
          <SearchInput
            className="core-search-field"
            label="Search designations"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search designations"
          />
          {list.isLoading ? (
            <p className="core-empty-message" role="status">
              Loading designations...
            </p>
          ) : list.isError ? (
            <div>
              <p className="core-inline-notice" role="alert">
                {list.error.message}
              </p>
              <Button variant="secondary" onClick={() => list.refetch()}>
                Try again
              </Button>
            </div>
          ) : (
            groups.map((group) => (
              <div className="core-designation-group" key={group.id ?? 'unassigned'}>
                <p>{group.name}</p>
                {group.titles.map((designation) => (
                  <div
                    className={`core-designation-row${selected?.id === designation.id ? ' is-selected' : ''}`}
                    key={designation.id}
                  >
                    <button
                      className={`core-designation-choice${selected?.id === designation.id ? ' is-selected' : ''}`}
                      type="button"
                      aria-pressed={selected?.id === designation.id}
                      disabled={isBusy}
                      onClick={() => {
                        save.reset();
                        setSelectedId(designation.id);
                        setNotice('');
                      }}
                    >
                      <span>{designation.name}</span>
                    </button>
                    <div
                      className="core-designation-row__actions"
                      role="group"
                      aria-label={`${designation.name} designation actions`}
                    >
                      <Button
                        variant="text"
                        size="small"
                        className="core-designation-row__action"
                        aria-label="Edit"
                        title="Edit designation"
                        disabled={isBusy}
                        onClick={() => {
                          save.reset();
                          setSelectedId(designation.id);
                          setNotice('');
                        }}
                      >
                        <PencilIcon />
                      </Button>
                      <Button
                        variant="text"
                        size="small"
                        className="core-designation-row__action"
                        aria-label="Add"
                        title="Add designation"
                        disabled={isBusy}
                        onClick={openNewDesignation}
                      >
                        <Icon icon={plus} aria-hidden="true" />
                      </Button>
                      <Button
                        variant="text"
                        size="small"
                        className="core-designation-row__action core-designation-row__action--delete"
                        aria-label="Delete"
                        title="Delete designation"
                        disabled={isBusy}
                        onClick={() => {
                          remove.reset();
                          setDeletingDesignation(designation);
                        }}
                      >
                        <Icon icon={trash2} className="action-icon--delete" aria-hidden="true" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            ))
          )}
          {!list.isLoading && !list.isError && !groups.length ? (
            <p className="core-empty-message">
              {designations.length
                ? 'No designations match your search.'
                : 'No designations found.'}
            </p>
          ) : null}
        </StickySidebar>
        <div className="core-designation-details">
          {selected && !list.isError ? (
            <DesignationEditor
              key={selected.id}
              designation={selected}
              notice={creating ? '' : notice}
              onNotice={setNotice}
              departments={departments}
              gradeOptions={gradeOptions}
              save={save}
              busy={remove.isPending}
            />
          ) : null}
          <GradesSection grades={grades} onSave={saveGrade} />
        </div>
      </div>
      <Drawer
        open={creating}
        title="Add designation"
        description="Enter the designation details."
        onClose={() => {
          if (save.isPending) return;
          setCreating(false);
          setNotice('');
        }}
      >
        {creating ? (
          <DesignationEditor
            designation={{ name: '', code: '', level: '' }}
            isNew
            notice={notice}
            onNotice={setNotice}
            save={save}
            busy={remove.isPending}
            departments={departments}
            gradeOptions={gradeOptions}
            onCancel={() => {
              setCreating(false);
              setNotice('');
            }}
          />
        ) : null}
      </Drawer>
      <ConfirmationDialog
        open={Boolean(deletingDesignation)}
        title={`Delete ${deletingDesignation?.name ?? 'designation'}?`}
        description={
          deletingDesignation ? (
            <>
              Are you sure? Employees assigned to this designation may be affected.
              {remove.isError ? (
                <span className="core-inline-notice" role="alert">
                  {' '}
                  {remove.error.message}
                </span>
              ) : null}
            </>
          ) : (
            ''
          )
        }
        confirmText="Yes, delete"
        confirmVariant="danger"
        onConfirm={confirmDeleteDesignation}
        onCancel={() => {
          setDeletingDesignation(null);
          remove.reset();
        }}
        busy={isBusy}
      />
    </section>
  );
}
