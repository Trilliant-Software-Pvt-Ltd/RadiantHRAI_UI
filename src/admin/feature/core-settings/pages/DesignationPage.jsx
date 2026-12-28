import { useId, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Select } from '@/shared/components/forms/Select';
import { SearchInput } from '@/shared/components/forms/SearchInput';
import { TextInput } from '@/shared/components/forms/TextInput';
import { Textarea } from '@/shared/components/forms/Textarea';
import { ToggleSwitch } from '@/shared/components/forms/ToggleSwitch';
import { Button } from '@/shared/components/ui/Button';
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
import { designationGroups } from '@/admin/feature/core-settings/data/coreSettingsData';
import { designationSchema } from '@/admin/validations/core-settings/schemas';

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

function DesignationEditor({ designation, grades, isNew = false, notice, onNotice, onCancel }) {
  const { showToast } = useToast();
  const [eligibilityEnabled, setEligibilityEnabled] = useState(true);
  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(designationSchema),
    defaultValues: {
      name: designation.name,
      code: designation.code,
      department: 'Engineering',
      level: designation.level,
      minimum: '12,00,000',
      maximum: '22,00,000',
      minimumAge: 23,
      maximumAge: 45,
      minimumExperience: 5,
      maximumExperience: 9,
      hiringBudgetMinimum: '14,00,000',
      hiringBudgetMaximum: '20,00,000',
      referralBonus: '50,000',
      referralLimit: 3,
      responsibilities:
        '• Design, build and review services for the core HR platform. • Mentor 2 to 4 engineers and run code reviews. • Own reliability for core services.',
    },
  });
  const onSubmit = handleSubmit(() =>
    showToast({
      type: 'warning',
      title: 'Designation not saved',
      description: 'Saving designations is not available in this preview.',
    }),
  );
  const referralBonusField = register('referralBonus');

  return (
    <form className="core-designation-form" onSubmit={onSubmit} noValidate>
      <section className="core-panel core-catalog-editor">
        <header className="core-panel__header">
          <div>
            <h2>Designation details</h2>
            <p>
              {designation.name} ·{' '}
              {designation.name === 'Senior Software Engineer'
                ? 'used by 18 employees'
                : 'sample role'}
            </p>
          </div>
        </header>
        <div className="core-form-grid">
          <TextInput
            {...register('name')}
            label="Designation name"
            required
            error={errors.name?.message}
          />
          <TextInput
            {...register('code')}
            label="Designation code"
            required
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
                options={[
                  { value: 'Engineering', label: 'Engineering' },
                  { value: 'Human Resources', label: 'Human Resources' },
                  { value: 'Finance', label: 'Finance' },
                ]}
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
                options={grades.map((grade) => ({ value: grade.id, label: grade.name }))}
                hint="Pick from the preview grades below."
              />
            )}
          />
        </div>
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
          className="core-designation-salary-range"
        />
        <div className="core-salary-band">
          <span>L4 band: ₹8L to ₹28L</span>
          <span>Current median: ₹16.4L</span>
          <div>
            <i />
          </div>
        </div>
        <p className="core-field-hint core-designation-salary-hint">
          Offers outside this range need approval from HR head.
        </p>
        <div className="core-editor-section core-designation-responsibilities">
          <div className="core-editor-section__heading">
            <div>
              <h3>Key responsibilities</h3>
            </div>
            <Button
              variant="ai"
              size="small"
              onClick={() => onNotice('AI drafting is not connected in this preview.')}
            >
              ✦ Draft with AI
            </Button>
          </div>
          <Textarea {...register('responsibilities')} aria-label="Key responsibilities" rows={4} />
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
          <ToggleSwitch
            aria-label="Enable eligibility criteria"
            checked={eligibilityEnabled}
            onChange={(event) => setEligibilityEnabled(event.target.checked)}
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
              helper="Must be 18 or older. Leave blank for no limit."
              className="core-eligibility-field--age"
            />
            <RangeField
              label="Experience"
              minimumName="minimumExperience"
              maximumName="maximumExperience"
              register={register}
              suffix="years"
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
              helper="Must sit inside the salary range."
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
      <footer className={isNew ? 'core-drawer-footer' : 'core-form-footer'}>
        <Button variant="secondary" onClick={isNew ? onCancel : undefined}>
          {isNew ? 'Cancel' : 'Discard'}
        </Button>
        <Button type="submit">Save designation</Button>
      </footer>
    </form>
  );
}

export default function DesignationsPage() {
  const { grades, saveGrade } = useGradePreview();
  const { showToast } = useToast();
  const [selected, setSelected] = useState({
    name: 'Senior Software Engineer',
    code: 'SSE',
    level: 'L4',
  });
  const [query, setQuery] = useState('');
  const [creating, setCreating] = useState(false);
  const [newDesignationLevel, setNewDesignationLevel] = useState('L2');
  const [deletingDesignation, setDeletingDesignation] = useState(null);
  const [notice, setNotice] = useState('');
  const groups = designationGroups
    .map((group) => ({
      ...group,
      titles: group.titles.filter((title) => title.toLowerCase().includes(query.toLowerCase())),
    }))
    .filter((group) => group.titles.length);
  const openNewDesignation = (level = 'L2') => {
    setNewDesignationLevel(level);
    setCreating(true);
    setNotice('');
  };
  const confirmDeleteDesignation = () => {
    setDeletingDesignation(null);
    showToast({
      type: 'warning',
      title: 'Designation not deleted',
      description: 'Deletion is not connected in this preview. No changes were made.',
    });
  };
  const getDeleteDescription = (designation) =>
    designation.name === 'Senior Software Engineer'
      ? 'Are you sure? 18 employees have this designation.'
      : 'Are you sure? Employees assigned to this designation may be affected.';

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
            <Button onClick={() => openNewDesignation()}>＋ Add designation</Button>
          </>
        }
      />
      <div className="core-catalog-layout">
        <section className="core-panel core-catalog-list">
          <SearchInput
            className="core-search-field"
            label="Search designations"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search designations"
          />
          {groups.map((group) => (
            <div className="core-designation-group" key={group.level}>
              <p>{grades.find((grade) => grade.id === group.level)?.name}</p>
              {group.titles.map((title) => (
                <div
                  className={`core-designation-row${selected.name === title ? ' is-selected' : ''}`}
                  key={title}
                >
                  <button
                    className={`core-designation-choice${selected.name === title ? ' is-selected' : ''}`}
                    type="button"
                    aria-pressed={selected.name === title}
                    onClick={() => {
                      setSelected({
                        name: title,
                        code: title === 'Senior Software Engineer' ? 'SSE' : 'ROLE',
                        level: group.level,
                      });
                      setNotice('');
                    }}
                  >
                    <span>{title}</span>
                  </button>
                  <div
                    className="core-designation-row__actions"
                    role="group"
                    aria-label={`${title} designation actions`}
                  >
                    <Button
                      variant="text"
                      size="small"
                      className="core-designation-row__action"
                      aria-label="Edit"
                      title="Edit designation"
                      onClick={() => {
                        setSelected({
                          name: title,
                          code: title === 'Senior Software Engineer' ? 'SSE' : 'ROLE',
                          level: group.level,
                        });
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
                      onClick={() => openNewDesignation(group.level)}
                    >
                      <Icon icon={plus} aria-hidden="true" />
                    </Button>
                    <Button
                      variant="text"
                      size="small"
                      className="core-designation-row__action core-designation-row__action--delete"
                      aria-label="Delete"
                      title="Delete designation"
                      onClick={() =>
                        setDeletingDesignation({
                          name: title,
                          code: title === 'Senior Software Engineer' ? 'SSE' : 'ROLE',
                          level: group.level,
                        })
                      }
                    >
                      <Icon icon={trash2} aria-hidden="true" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          ))}
          {!groups.length ? (
            <p className="core-empty-message">No designations match your search.</p>
          ) : null}
        </section>
        <div className="core-designation-details">
          <DesignationEditor
            key={`${selected.name}-${selected.code}`}
            designation={selected}
            grades={grades}
            notice={creating ? '' : notice}
            onNotice={setNotice}
          />
          <GradesSection grades={grades} onSave={saveGrade} />
        </div>
      </div>
      <Drawer
        open={creating}
        title="Add designation"
        description="Under Northwind Logistics"
        onClose={() => {
          setCreating(false);
          setNotice('');
        }}
      >
        {creating ? (
          <DesignationEditor
            designation={{ name: '', code: '', level: newDesignationLevel }}
            grades={grades}
            isNew
            notice={notice}
            onNotice={setNotice}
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
        description={deletingDesignation ? getDeleteDescription(deletingDesignation) : ''}
        confirmText="Yes, delete"
        confirmVariant="danger"
        onConfirm={confirmDeleteDesignation}
        onCancel={() => setDeletingDesignation(null)}
      />
    </section>
  );
}
