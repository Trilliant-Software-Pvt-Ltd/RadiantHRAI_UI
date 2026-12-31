import { useEffect, useRef, useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Icon } from '@iconify/react';
import check from '@iconify-icons/lucide/check';
import chevronLeft from '@iconify-icons/lucide/chevron-left';
import chevronRight from '@iconify-icons/lucide/chevron-right';
import circleInfo from '@iconify-icons/lucide/info';
import layoutGrid from '@iconify-icons/lucide/layout-grid';
import listIcon from '@iconify-icons/lucide/list';
import pencil from '@iconify-icons/lucide/pencil';
import trash2 from '@iconify-icons/lucide/trash-2';
import { Select } from '@/shared/components/forms/Select';
import { TextInput } from '@/shared/components/forms/TextInput';
import { ToggleSwitch } from '@/shared/components/forms/ToggleSwitch';
import { DataTable } from '@/shared/components/tables/DataTable';
import { Button } from '@/shared/components/ui/Button';
import { StatusChip } from '@/shared/components/ui/StatusChip';

const requestRows = [
  {
    type: 'Attendance policy',
    appliesTo: 'All employees',
    monthlyLimit: '3 / month',
    autoApprove: 'After 2 days',
    backDate: '7 days',
    futureDate: '0 days',
    status: 'Live',
    section: 'missing-punch',
  },
  {
    type: 'Regularization',
    appliesTo: 'All employees',
    monthlyLimit: '2 / month',
    autoApprove: 'After 1 day',
    backDate: '3 days',
    futureDate: '0 days',
    status: 'Live',
    section: 'regularization',
  },
  {
    type: 'Work from home',
    appliesTo: 'All entities',
    monthlyLimit: '5 / month',
    autoApprove: 'Auto',
    backDate: '2 days',
    futureDate: '14 days',
    status: 'Live',
    section: 'work-from-home',
  },
  {
    type: 'Outdoor duty',
    appliesTo: 'All entities',
    monthlyLimit: 'No limit',
    autoApprove: 'After 1 day',
    backDate: '3 days',
    futureDate: '3 days',
    status: 'Draft',
    section: 'outdoor-duty',
  },
];

const requestSchema = z.object({
  missingPunchAfter: z.string().min(1),
  outPunchWithoutIn: z.string().min(1),
  extraPunches: z.string().min(1),
  remindEmployee: z.boolean(),
  regularizationEnabled: z.boolean(),
  askWithin: z.string().min(1),
  monthlyRequests: z.coerce.number().int().min(0),
  askForProof: z.boolean(),
  workFromHomeEnabled: z.boolean(),
  homeWhoCanAsk: z.string().min(1),
  homeTypes: z.string().min(1),
  homeDaysPerMonth: z.coerce.number().int().min(0),
  homeAskAtLeast: z.string().min(1),
  homePunchDays: z.string().min(1),
  homeFromAnotherCountry: z.string().min(1),
  outdoorDutyEnabled: z.boolean(),
  outdoorWhoCanAsk: z.string().min(1),
  outdoorAsk: z.string().min(1),
  punchAtVisit: z.string().min(1),
  travelTime: z.string().min(1),
  requestStartDestination: z.boolean(),
  requestCustomerProject: z.boolean(),
  requestExpectedTimes: z.boolean(),
  requestSupportingFile: z.boolean(),
});

function RequestSelect({ control, name, label, value, hint, required = false }) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field }) => (
        <Select
          {...field}
          label={label}
          required={required}
          options={[{ value, label: value }]}
          placeholder=""
          hint={hint}
        />
      )}
    />
  );
}

function RequestSection({ id, title, description, enabled, onToggle, children }) {
  return (
    <section className="attendance-request-section" id={id} aria-labelledby={`${id}-title`}>
      <header className="attendance-request-section__header">
        <div>
          <h2 id={`${id}-title`}>{title}</h2>
          <p>{description}</p>
        </div>
        {onToggle ? (
          <ToggleSwitch checked={enabled} onChange={onToggle} aria-label={`Enable ${title}`} />
        ) : null}
      </header>
      {children ? <div className="attendance-request-section__body">{children}</div> : null}
    </section>
  );
}

function RequestProgress({ onBack, onNext }) {
  return (
    <section className="attendance-shift-progress" aria-label="Attendance setup step">
      <span className="attendance-context-icon" aria-hidden="true">
        <Icon icon={circleInfo} />
      </span>
      <div className="attendance-shift-progress__title">
        <span>Step 3 of 5</span>
        <strong>Exceptions and requests</strong>
      </div>
      <div className="attendance-shift-progress__segments" aria-hidden="true">
        {[1, 2, 3, 4, 5].map((step) => (
          <span key={step} className={step < 3 ? 'is-complete' : step === 3 ? 'is-current' : ''} />
        ))}
      </div>
      <div className="attendance-shift-progress__actions">
        <Button
          size="small"
          variant="secondary"
          icon={<Icon icon={chevronLeft} />}
          onClick={onBack}
        >
          Setup overview
        </Button>
        <Button
          size="small"
          icon={<Icon icon={chevronRight} />}
          iconPosition="end"
          onClick={onNext}
        >
          Holiday calendar
        </Button>
      </div>
    </section>
  );
}

function RequestEditor({
  control,
  register,
  errors,
  values,
  onSubmit,
  onCancel,
  onSaveDraft,
  onSaveOverview,
  activeSection,
  onSectionChange,
  onContinue,
}) {
  return (
    <>
      <header className="attendance-exceptions-heading">
        <div>
          <h1>Exceptions and requests</h1>
          <p>Draft · Preview data; changes are not saved.</p>
        </div>
        <div className="attendance-exceptions-heading__actions">
          <div className="attendance-shift-view-toggle" role="group" aria-label="Request view">
            <Button
              size="small"
              variant="text"
              aria-label="Form view"
              aria-pressed="true"
              icon={<Icon icon={layoutGrid} />}
            >
            </Button>
            <Button
              size="small"
              variant="text"
              aria-label="List view"
              aria-pressed="false"
              icon={<Icon icon={listIcon} />}
              onClick={() => onSubmit('list')}
            >
            </Button>
          </div>
          <Button size="small" variant="secondary" onClick={onCancel}>
            Cancel
          </Button>
          <Button size="small" variant="secondary" onClick={onSaveDraft}>
            Save draft
          </Button>
        </div>
      </header>

      <div className="attendance-request-form-layout">
        <nav className="attendance-request-nav" aria-label="Request setup sections">
          <span>1 of 4 sections complete</span>
          {[
            ['missing-punch', 'Missing punch'],
            ['regularization', 'Regularization'],
            ['work-from-home', 'Work from home'],
            ['outdoor-duty', 'Outdoor duty'],
          ].map(([id, label], index) => (
            <a
              key={id}
              className={activeSection === id ? 'is-active' : ''}
              href={`#${id}`}
              onClick={() => onSectionChange(id)}
            >
              <span className="attendance-request-nav__marker" aria-hidden="true">
                {index === 0 ? <Icon icon={check} /> : null}
              </span>
              {label}
            </a>
          ))}
        </nav>

        <div className="attendance-request-sections">
          <RequestSection
            id="missing-punch"
            title="Missing punch"
            description="What counts as missing. The day shows Missing punch until it is fixed. It is never treated as an absence on its own."
          >
            <div className="attendance-request-fields">
              <RequestSelect
                control={control}
                name="missingPunchAfter"
                label="In punch with no out by"
                value="4 hours after shift end"
                required
              />
              <RequestSelect
                control={control}
                name="outPunchWithoutIn"
                label="Out punch with no in"
                value="Treat as a missing punch"
                required
              />
              <RequestSelect
                control={control}
                name="extraPunches"
                label="More than two punches in a day"
                value="Pair them in order, flag the odd one"
              />
            </div>
            <div className="attendance-request-setting">
              <div>
                <strong>Remind the employee</strong>
                <p>
                  Next morning in the app and by email, until it is fixed. The manager is told after
                  2 days.
                </p>
              </div>
              <ToggleSwitch {...register('remindEmployee')} aria-label="Remind the employee" />
            </div>
          </RequestSection>

          <RequestSection
            id="regularization"
            title="Regularization"
            description="How employees correct a missing punch, a late mark or short hours."
            enabled={values.regularizationEnabled}
            onToggle={register('regularizationEnabled').onChange}
          >
            {values.regularizationEnabled ? (
              <>
                <div className="attendance-request-fields">
                  <RequestSelect
                    control={control}
                    name="askWithin"
                    label="Ask within"
                    value="3 days of the date"
                    hint="After that, only HR can correct it."
                    required
                  />
                  <TextInput
                    label="Requests allowed per month"
                    type="number"
                    min="0"
                    hint="Counts missing punches, late marks and short hours."
                    {...register('monthlyRequests', { valueAsNumber: true })}
                    error={errors.monthlyRequests?.message}
                  />
                </div>
                <div className="attendance-request-reasons">
                  <strong>Reasons employees can pick</strong>
                  <div>
                    {[
                      'Forgot to punch',
                      'Device not working',
                      'On client visit',
                      'Network issue',
                      'Other (comment needed)',
                    ].map((reason) => (
                      <span key={reason}>{reason}</span>
                    ))}
                  </div>
                </div>
                <div className="attendance-request-setting">
                  <div>
                    <strong>Ask for proof</strong>
                    <p>Optional file such as a gate pass or email. PDF, JPG or PNG.</p>
                  </div>
                  <ToggleSwitch {...register('askForProof')} aria-label="Ask for proof" />
                </div>
                <aside className="attendance-request-info">
                  <Icon icon={circleInfo} aria-hidden="true" />
                  <p>
                    <strong>The original punch is kept</strong>
                    <span>
                      A fix adds a corrected entry next to the original. Reports show both, with who
                      approved it and when.
                    </span>
                  </p>
                </aside>
              </>
            ) : null}
          </RequestSection>

          <RequestSection
            id="work-from-home"
            title="Work from home"
            description="Employees ask for days in the app. The shift does not change on these days."
            enabled={values.workFromHomeEnabled}
            onToggle={register('workFromHomeEnabled').onChange}
          >
            {values.workFromHomeEnabled ? (
              <div className="attendance-request-fields">
                <RequestSelect
                  control={control}
                  name="homeWhoCanAsk"
                  label="Who can ask"
                  value="All shift groups except Warehouse"
                  required
                />
                <RequestSelect
                  control={control}
                  name="homeTypes"
                  label="Types allowed"
                  value="Full day, half day, recurring"
                  hint="Emergency and overseas requests can be added."
                />
                <TextInput
                  label="Days allowed per month"
                  required
                  type="number"
                  min="0"
                  {...register('homeDaysPerMonth', { valueAsNumber: true })}
                />
                <RequestSelect
                  control={control}
                  name="homeAskAtLeast"
                  label="Ask at least"
                  value="1 day before"
                />
                <RequestSelect
                  control={control}
                  name="homePunchDays"
                  label="Punch on these days"
                  value="Web or mobile, no boundary check"
                  hint="Location is still saved if geo-tagging is on."
                />
                <RequestSelect
                  control={control}
                  name="homeFromAnotherCountry"
                  label="Working from another country"
                  value="Not allowed"
                  hint="If allowed, it needs an extra HR approval."
                />
              </div>
            ) : null}
          </RequestSection>

          <RequestSection
            id="outdoor-duty"
            title="Outdoor duty"
            description="For field work, client visits and travel."
            enabled={values.outdoorDutyEnabled}
            onToggle={register('outdoorDutyEnabled').onChange}
          >
            {values.outdoorDutyEnabled ? (
              <>
                <div className="attendance-request-fields">
                  <RequestSelect
                    control={control}
                    name="outdoorWhoCanAsk"
                    label="Who can ask"
                    value="Field and sales shift groups"
                    required
                  />
                  <RequestSelect
                    control={control}
                    name="outdoorAsk"
                    label="Ask"
                    value="Before or on the same day"
                    hint="Late requests go to HR."
                  />
                  <RequestSelect
                    control={control}
                    name="punchAtVisit"
                    label="Punch at the visit"
                    value="GPS in and out at each stop"
                    hint="Several visits in one day are allowed."
                  />
                  <RequestSelect
                    control={control}
                    name="travelTime"
                    label="Travel time"
                    value="Counts as working time"
                  />
                </div>
                <fieldset className="attendance-request-proof-fields">
                  <legend>What the request asks for</legend>
                  <label>
                    <input type="checkbox" {...register('requestStartDestination')} />
                    Start and destination
                  </label>
                  <label>
                    <input type="checkbox" {...register('requestCustomerProject')} />
                    Customer or project
                  </label>
                  <label>
                    <input type="checkbox" {...register('requestExpectedTimes')} />
                    Expected times
                  </label>
                  <label>
                    <input type="checkbox" {...register('requestSupportingFile')} />
                    Supporting file
                  </label>
                </fieldset>
              </>
            ) : null}
          </RequestSection>

          <p className="attendance-request-form-note">
            Saved request types appear in the List view.
          </p>
          <footer className="attendance-request-form-footer">
            <Button variant="secondary" onClick={onCancel}>
              Cancel
            </Button>
            <Button variant="secondary" onClick={onSaveOverview}>
              Save and go to overview
            </Button>
            <Button
              type="submit"
              icon={<Icon icon={chevronRight} />}
              iconPosition="end"
              onClick={onContinue}
            >
              Save and continue to Holidays
            </Button>
          </footer>
        </div>
      </div>
    </>
  );
}

export function AttendanceExceptions({ contextBar, onBack, onSaveOverview, onNotice }) {
  const [view, setView] = useState('form');
  const [activeSection, setActiveSection] = useState('regularization');
  const pendingScrollSection = useRef('');
  const {
    control,
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(requestSchema),
    defaultValues: {
      missingPunchAfter: '4 hours after shift end',
      outPunchWithoutIn: 'Treat as a missing punch',
      extraPunches: 'Pair them in order, flag the odd one',
      remindEmployee: true,
      regularizationEnabled: true,
      askWithin: '3 days of the date',
      monthlyRequests: 5,
      askForProof: false,
      workFromHomeEnabled: true,
      homeWhoCanAsk: 'All shift groups except Warehouse',
      homeTypes: 'Full day, half day, recurring',
      homeDaysPerMonth: 8,
      homeAskAtLeast: '1 day before',
      homePunchDays: 'Web or mobile, no boundary check',
      homeFromAnotherCountry: 'Not allowed',
      outdoorDutyEnabled: true,
      outdoorWhoCanAsk: 'Field and sales shift groups',
      outdoorAsk: 'Before or on the same day',
      punchAtVisit: 'GPS in and out at each stop',
      travelTime: 'Counts as working time',
      requestStartDestination: true,
      requestCustomerProject: true,
      requestExpectedTimes: true,
      requestSupportingFile: false,
    },
  });
  const values = useWatch({ control });

  useEffect(() => {
    if (view === 'form' && pendingScrollSection.current) {
      document
        .getElementById(pendingScrollSection.current)
        ?.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
      pendingScrollSection.current = '';
    }
  }, [view, activeSection]);

  const columns = [
    { key: 'type', header: 'Type', accessor: 'type' },
    { key: 'appliesTo', header: 'Applies to', accessor: 'appliesTo' },
    { key: 'monthlyLimit', header: 'Monthly limit', accessor: 'monthlyLimit' },
    { key: 'autoApprove', header: 'Auto-approve', accessor: 'autoApprove' },
    { key: 'backDate', header: 'Back date', accessor: 'backDate' },
    { key: 'futureDate', header: 'Future date', accessor: 'futureDate' },
    {
      key: 'status',
      header: 'Status',
      render: (row) => (
        <StatusChip
          className="attendance-request-status"
          variant={row.status === 'Live' ? 'success' : 'warning'}
        >
          {row.status}
        </StatusChip>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (row) => (
        <div className="attendance-request-row-actions">
          <Button
            size="small"
            variant="text"
            aria-label={`Edit ${row.type}`}
            onClick={() => {
              pendingScrollSection.current = row.section;
              setActiveSection(row.section);
              setView('form');
            }}
          >
            <Icon icon={pencil} className="action-icon--edit" aria-hidden="true" />
          </Button>
          <Button
            size="small"
            variant="text"
            className="attendance-request-delete"
            aria-label={`Delete ${row.type}`}
            onClick={() => onNotice(`Deleting ${row.type} is not available in this preview.`)}
          >
            <Icon icon={trash2} className="action-icon--delete" aria-hidden="true" />
          </Button>
        </div>
      ),
    },
  ];

  const saveDraft = () =>
    handleSubmit(() => {
      onNotice('Preview only: no exception settings were saved.');
    })();
  const saveAndGoOverview = handleSubmit(onSaveOverview);

  return (
    <div className="attendance-exceptions">
      <RequestProgress
        onBack={onBack}
        onNext={() => onNotice('Holiday calendar is not available in this preview.')}
      />
      {contextBar}
      {view === 'form' ? (
        <RequestEditor
          control={control}
          register={register}
          errors={errors}
          values={values}
          onSubmit={(nextView) => setView(nextView)}
          onCancel={onBack}
          onSaveDraft={saveDraft}
          onSaveOverview={handleSubmit(onSaveOverview)}
          activeSection={activeSection}
          onSectionChange={setActiveSection}
          onContinue={handleSubmit(() =>
            onNotice(
              'Preview only: no exception settings were saved. Holiday calendar is not available in this preview.',
            ),
          )}
        />
      ) : (
        <>
          <header className="attendance-exceptions-heading">
            <div>
              <h1>Exceptions and requests</h1>
              <p>Draft · Preview data; changes are not saved.</p>
            </div>
            <div className="attendance-exceptions-heading__actions">
              <div className="attendance-shift-view-toggle" role="group" aria-label="Request view">
                <Button
                  size="small"
                  variant="text"
                  aria-label="Form view"
                  aria-pressed="false"
                  icon={<Icon icon={layoutGrid} />}
                  onClick={() => setView('form')}
                >
                </Button>
                <Button
                  size="small"
                  variant="text"
                  aria-label="List view"
                  aria-pressed="true"
                  icon={<Icon icon={listIcon} />}
                >
                </Button>
              </div>
              <Button size="small" variant="secondary" onClick={onBack}>
                Cancel
              </Button>
              <Button size="small" variant="secondary" onClick={saveDraft}>
                Save draft
              </Button>
            </div>
          </header>
          <section className="attendance-request-list-card" aria-labelledby="request-list-title">
            <header>
              <h2 id="request-list-title">Requests &amp; policies</h2>
              <p>
                Everything employees can request. Each row is a type you set up above — edit or
                remove it here.
              </p>
            </header>
            <DataTable
              className="attendance-request-table"
              caption="Requests and policies"
              columns={columns}
              rows={requestRows}
              rowKey="type"
            />
          </section>
          <footer className="attendance-request-list-footer">
            <Button variant="secondary" onClick={onBack}>
              Cancel
            </Button>
            <Button variant="secondary" onClick={saveAndGoOverview}>
              Save and go to overview
            </Button>
            <Button
              icon={<Icon icon={chevronRight} />}
              iconPosition="end"
              onClick={() => onNotice('Holiday calendar is not available in this preview.')}
            >
              Save and continue to Holidays
            </Button>
          </footer>
        </>
      )}
    </div>
  );
}
