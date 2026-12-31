import { useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Icon } from '@iconify/react';
import arrowRight from '@iconify-icons/lucide/arrow-right';
import check from '@iconify-icons/lucide/check';
import chevronLeft from '@iconify-icons/lucide/chevron-left';
import chevronRight from '@iconify-icons/lucide/chevron-right';
import clock from '@iconify-icons/lucide/clock';
import circleInfo from '@iconify-icons/lucide/info';
import layoutGrid from '@iconify-icons/lucide/layout-grid';
import listIcon from '@iconify-icons/lucide/list';
import pencil from '@iconify-icons/lucide/pencil';
import trash2 from '@iconify-icons/lucide/trash-2';
import { Checkbox } from '@/shared/components/forms/Checkbox';
import { Select } from '@/shared/components/forms/Select';
import { TextInput } from '@/shared/components/forms/TextInput';
import { ToggleSwitch } from '@/shared/components/forms/ToggleSwitch';
import { DataTable } from '@/shared/components/tables/DataTable';
import { Button } from '@/shared/components/ui/Button';
import { StickySidebar } from '@/shared/components/ui/StickySidebar';
import { StatusChip } from '@/shared/components/ui/StatusChip';

const sampleShifts = [
  {
    id: 'general',
    name: 'General',
    code: 'GEN',
    entity: 'All entities (3)',
    timing: '9:30 AM to 6:30 PM',
    startTime: '09:30',
    endTime: '18:30',
    workingDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
    lateAfter: '10 min',
    overtime: 'After 30 min',
    status: 'Ready',
    type: 'Fixed',
    listDetail: 'Fixed',
  },
  {
    id: 'kharadi',
    name: 'General (Kharadi)',
    code: 'GEN-KHR',
    entity: 'Kharadi',
    timing: '10:00 AM to 7:00 PM',
    startTime: '10:00',
    endTime: '19:00',
    workingDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
    lateAfter: '10 min',
    overtime: 'After 30 min',
    status: 'Ready',
    type: 'Fixed',
    listDetail: 'Own rules',
  },
  {
    id: 'night',
    name: 'Night',
    code: 'NGT',
    entity: 'Pimpri-Chinchwad',
    timing: '10:00 PM to 7:00 AM',
    startTime: '22:00',
    endTime: '07:00',
    workingDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
    lateAfter: '15 min',
    overtime: 'After 30 min',
    status: 'Ready',
    type: 'Night',
    listDetail: 'Fixed, crosses midnight',
  },
  {
    id: 'warehouse',
    name: 'Warehouse rotational',
    code: 'WRH',
    entity: 'Hinjewadi',
    timing: '6 AM, 2 PM, 10 PM',
    startTime: '06:00',
    endTime: '14:00',
    workingDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
    lateAfter: '10 min',
    overtime: 'Not allowed',
    status: 'Draft',
    type: 'Rotational',
    listDetail: 'Rotates every week',
  },
];

const weekdays = [
  ['Mon', 'Monday'],
  ['Tue', 'Tuesday'],
  ['Wed', 'Wednesday'],
  ['Thu', 'Thursday'],
  ['Fri', 'Friday'],
  ['Sat', 'Saturday'],
  ['Sun', 'Sunday'],
];

const shiftSchema = z.object({
  name: z.string().trim().min(1, 'Enter a shift name.'),
  code: z.string().trim().min(1, 'Enter a shift code.'),
  workingDays: z.array(z.string()).min(1, 'Choose at least one working day.'),
});

const timeOptions = ['0', '5', '10', '15', '20', '30', '45', '60'].map((value) => ({
  value,
  label: `${value} minutes`,
}));

const breakOptions = [
  { value: '0', label: 'No break' },
  { value: '15', label: '15 minutes' },
  { value: '30', label: '30 minutes' },
  { value: '45', label: '45 minutes' },
  { value: '60', label: '1 hour, unpaid' },
  { value: '90', label: '1 hour 30 minutes' },
  { value: '120', label: '2 hours' },
  { value: 'custom', label: 'Custom duration' },
];

function getShiftLength(start, end) {
  const parseTime = (time) => {
    const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(time ?? '');
    return match ? Number(match[1]) * 60 + Number(match[2]) : null;
  };
  const startMinutes = parseTime(start);
  const endMinutes = parseTime(end);
  if (startMinutes === null || endMinutes === null) return null;
  const minutes = (endMinutes - startMinutes + 1440) % 1440;
  return `${Math.floor(minutes / 60)}h ${String(minutes % 60).padStart(2, '0')}m`;
}

function ShiftSection({ id, title, description, children }) {
  return (
    <section className="attendance-shift-section" id={id} aria-labelledby={`${id}-title`}>
      <header className="attendance-shift-section__header">
        <h2 id={`${id}-title`}>{title}</h2>
        <p>{description}</p>
      </header>
      <div className="attendance-shift-section__body">{children}</div>
    </section>
  );
}

function ShiftSelectField({ control, name, label, options, hint, className = '', required }) {
  const field = (
    <Controller
      control={control}
      name={name}
      render={({ field }) => (
        <Select
          {...field}
          label={label}
          options={options}
          placeholder=""
          hint={hint}
          required={required}
        />
      )}
    />
  );
  return className ? <div className={className}>{field}</div> : field;
}

function ShiftForm({ shift, organizationName, entityLabel, onCancel, onNotice }) {
  const [customBreak, setCustomBreak] = useState(false);
  const {
    control,
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(shiftSchema),
    defaultValues: {
      organization: organizationName,
      entity: shift?.entity ?? entityLabel ?? 'All entities (3)',
      name: shift?.name ?? '',
      code: shift?.code ?? '',
      type: shift?.type ?? 'Fixed',
      startTime: shift?.startTime ?? '09:30',
      endTime: shift?.endTime ?? '18:30',
      breakMinutes: shift?.id === 'night' ? '45' : '60',
      timeZone: 'Asia/Kolkata',
      workingDays: shift?.workingDays ?? ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
      countedFrom: 'First punch',
      scheduledHours: '8',
      fullDayHours: '7',
      halfDayHours: '4',
      lateAfter: '10',
      earlyBefore: '10',
      allowedMarks: '3',
      countLateEarly: 'Together',
      extraMarkAction: 'Flag a half day for HR review',
      shortHoursAction: 'Flag for HR review',
      lessHoursAction: 'Flag absence for HR review',
      useFewerMethods: false,
      biometric: true,
      webPunch: true,
      mobileApp: true,
      enableOvertime: true,
      overtimeStarts: '30 minutes past shift end',
      maxOvertime: '4 hours',
      overtimeApprover: 'Reporting manager',
      overtimeBenefit: 'Pay or comp off, never both',
      holidayOvertime: 'Counted separately, at its own rate',
      enableCoff: true,
      coffBands: [],
    },
  });
  const useFewerMethods = useWatch({ control, name: 'useFewerMethods' });
  const enableOvertime = useWatch({ control, name: 'enableOvertime' });
  const enableCoff = useWatch({ control, name: 'enableCoff' });
  const startTime = useWatch({ control, name: 'startTime' });
  const endTime = useWatch({ control, name: 'endTime' });
  const shiftLength = getShiftLength(startTime, endTime);

  const onSubmit = () => onNotice('Preview only: no shift settings were saved.');

  return (
    <>
      <header className="attendance-shift-editor-heading">
        <div>
          <h1>{shift?.name || 'New shift'}</h1>
          <p>Draft · Preview data; changes are not saved.</p>
        </div>
        <div className="attendance-shift-editor-actions">
          <div className="attendance-shift-view-toggle" role="group" aria-label="Shift view">
            <Button
              size="small"
              variant="text"
              aria-label="Form view"
              aria-pressed="true"
              icon={<Icon icon={layoutGrid} />}
            >
              Form view
            </Button>
            <Button
              size="small"
              variant="text"
              aria-label="List view"
              aria-pressed="false"
              icon={<Icon icon={listIcon} />}
              onClick={onCancel}
            >
              List view
            </Button>
          </div>
          <Button size="small" variant="secondary" onClick={onCancel}>
            Cancel
          </Button>
          <Button size="small" variant="secondary" onClick={handleSubmit(onSubmit)}>
            Save draft
          </Button>
        </div>
      </header>

      <form className="attendance-shift-form" onSubmit={handleSubmit(onSubmit)}>
        <StickySidebar
          as="nav"
          breakpoint={1000}
          className="attendance-shift-nav"
          aria-label="Shift setup sections"
        >
          <span>Setup sections</span>
          {[
            ['shift-basics', 'Basics'],
            ['shift-timing', 'Timing and breaks'],
            ['shift-days', 'Working days'],
            ['shift-hours', 'Working hours'],
            ['shift-grace', 'Grace, late and early'],
            ['shift-short-hours', 'Short hours and half day'],
            ['shift-coff', 'COFF schedule'],
            ['shift-punch-methods', 'Punch methods'],
          ].map(([id, label], index) => (
            <a key={id} className={index === 0 ? 'is-active' : ''} href={`#${id}`}>
              <span className="attendance-shift-nav__marker" aria-hidden="true">
                {index === 0 ? <Icon icon={check} /> : null}
              </span>
              {label}
            </a>
          ))}
        </StickySidebar>

        <div className="attendance-shift-sections">
          <ShiftSection
            id="shift-basics"
            title="Basics"
            description="Name the shift and choose where it applies."
          >
            <div className="attendance-shift-fields">
              <ShiftSelectField
                control={control}
                name="organization"
                label="Organization"
                required
                options={[{ value: organizationName, label: organizationName }]}
              />
              <ShiftSelectField
                control={control}
                name="entity"
                label="Entities"
                required
                hint="Kharadi has its own version of this shift."
                options={['All entities (3)', 'Kharadi', 'Pimpri-Chinchwad', 'Hinjewadi'].map(
                  (value) => ({ value, label: value }),
                )}
              />
              <TextInput
                label="Shift name"
                required
                {...register('name')}
                error={errors.name?.message}
              />
              <TextInput
                label="Shift code"
                required
                hint="Shown in rosters and reports."
                {...register('code')}
                error={errors.code?.message}
              />
              <ShiftSelectField
                control={control}
                name="type"
                label="Shift type"
                required
                className="attendance-shift-field--full"
                hint="Fixed, night, rotational or flexible. The fields below change with the type."
                options={['Fixed', 'Night', 'Rotational', 'Flexible'].map((value) => ({
                  value,
                  label: value,
                }))}
              />
            </div>
          </ShiftSection>

          <ShiftSection
            id="shift-timing"
            title="Timing and breaks"
            description="When the shift runs. Scheduled hours are separate from breaks."
          >
            <div className="attendance-shift-timing">
              <div className="attendance-shift-times">
                <TextInput label="Shift start" type="time" required {...register('startTime')} />
                <Icon
                  className="attendance-shift-time-arrow"
                  icon={arrowRight}
                  aria-hidden="true"
                />
                <TextInput label="Shift end" type="time" required {...register('endTime')} />
                {shiftLength !== null ? (
                  <p className="attendance-shift-length">
                    Shift length <span>{shiftLength}</span>
                  </p>
                ) : null}
              </div>
              <Controller
                control={control}
                name="breakMinutes"
                render={({ field }) => {
                  const isCustom =
                    customBreak || !breakOptions.some((option) => option.value === field.value);
                  return (
                    <div className="attendance-shift-break">
                      <Select
                        {...field}
                        label="Break"
                        options={breakOptions}
                        placeholder=""
                        value={isCustom ? 'custom' : field.value}
                        hint="Minutes deducted from scheduled hours."
                        onChange={(value) => {
                          setCustomBreak(value === 'custom');
                          if (value !== 'custom') field.onChange(value);
                        }}
                      />
                      {isCustom ? (
                        <TextInput
                          label="Custom break (minutes)"
                          type="number"
                          min="0"
                          value={field.value}
                          onChange={field.onChange}
                        />
                      ) : null}
                    </div>
                  );
                }}
              />
              <ShiftSelectField
                control={control}
                name="timeZone"
                label="Time zone"
                className="attendance-shift-field--full"
                hint="A shift that crosses midnight counts on the day it starts."
                options={[
                  { value: 'Asia/Kolkata', label: 'Site time zone (IST, GMT+5:30)' },
                  { value: 'UTC', label: 'UTC' },
                ]}
              />
            </div>
          </ShiftSection>

          <ShiftSection
            id="shift-days"
            title="Working days"
            description="Days this shift runs. The other days are simply not working days, so there is no weekly off to set up."
          >
            <Controller
              control={control}
              name="workingDays"
              render={({ field }) => (
                <fieldset className="attendance-shift-days">
                  <legend>Working days</legend>
                  {weekdays.map(([value, label]) => (
                    <Checkbox
                      key={value}
                      label={value}
                      aria-label={label}
                      checked={field.value.includes(value)}
                      onChange={(event) => {
                        const nextDays = event.target.checked
                          ? [...field.value, value]
                          : field.value.filter((day) => day !== value);
                        field.onChange(nextDays);
                      }}
                    />
                  ))}
                  <p className="attendance-shift-days__summary">
                    {field.value.length} {field.value.length === 1 ? 'working day' : 'working days'}
                    {' · '}
                    {weekdays.filter(([value]) => !field.value.includes(value)).length
                      ? `${weekdays
                          .filter(([value]) => !field.value.includes(value))
                          .map(([value]) => value)
                          .join(', ')} off`
                      : 'No days off'}
                  </p>
                  {errors.workingDays?.message ? (
                    <span className="field__error">{errors.workingDays.message}</span>
                  ) : null}
                </fieldset>
              )}
            />
          </ShiftSection>

          <ShiftSection
            id="shift-hours"
            title="Working hours"
            description="Scheduled, actual, break and payable hours."
          >
            <div className="attendance-shift-fields">
              <ShiftSelectField
                control={control}
                name="countedFrom"
                label="Hours are counted from"
                hint="Choose how working hours are counted."
                options={['First punch', 'Scheduled start', 'Every in and out pair'].map(
                  (value) => ({
                    value,
                    label: value,
                  }),
                )}
              />
              <TextInput
                label="Scheduled hours"
                type="number"
                min="0"
                step="any"
                hint="Hours can be adjusted in this preview."
                {...register('scheduledHours')}
              />
              <TextInput
                label="Minimum for a full day"
                type="number"
                min="0"
                step="any"
                {...register('fullDayHours')}
              />
              <TextInput
                label="Minimum for a half day"
                type="number"
                min="0"
                step="any"
                {...register('halfDayHours')}
              />
            </div>
          </ShiftSection>

          <ShiftSection
            id="shift-grace"
            title="Grace, late and early"
            description="How much leeway employees get, and what happens when it runs out."
          >
            <div className="attendance-shift-fields">
              <ShiftSelectField
                control={control}
                name="lateAfter"
                label="Late after"
                options={timeOptions}
                required
              />
              <ShiftSelectField
                control={control}
                name="earlyBefore"
                label="Early if out before end by"
                options={timeOptions}
                required
              />
              <TextInput
                label="Late or early marks allowed"
                type="number"
                min="0"
                hint="Per calendar month."
                {...register('allowedMarks')}
              />
              <ShiftSelectField
                control={control}
                name="countLateEarly"
                label="Count late and early"
                hint="Or separately, or as total short minutes."
                options={['Together', 'Separately', 'Total short minutes'].map((value) => ({
                  value,
                  label: value,
                }))}
              />
              <ShiftSelectField
                control={control}
                name="extraMarkAction"
                label="After that, each extra mark"
                className="attendance-shift-field--full"
                hint="HR confirms before anything reaches payroll."
                options={['Flag a half day for HR review', 'Flag for HR review', 'No action'].map(
                  (value) => ({ value, label: value }),
                )}
              />
            </div>
            <div className="attendance-shift-example">
              <strong>EXAMPLE</strong>
              <p>In 9 minutes late: on time.</p>
              <p>In 22 minutes late: late mark 1 of 3. No deduction.</p>
              <p>
                4th mark this month: a half day is flagged for HR. Nothing is deducted
                automatically.
              </p>
            </div>
          </ShiftSection>

          <ShiftSection
            id="shift-short-hours"
            title="Short hours and half day"
            description="When worked hours fall below the minimum."
          >
            <div className="attendance-shift-fields">
              <ShiftSelectField
                control={control}
                name="shortHoursAction"
                label="Between 4h and 7h 30m"
                options={['Flag for HR review', 'Count as half day', 'No action'].map((value) => ({
                  value,
                  label: value,
                }))}
              />
              <ShiftSelectField
                control={control}
                name="lessHoursAction"
                label="Less than 4h"
                options={['Flag absence for HR review', 'Count as absent', 'No action'].map(
                  (value) => ({ value, label: value }),
                )}
              />
            </div>
          </ShiftSection>

          <ShiftSection
            id="shift-punch-methods"
            title="Punch methods"
            description="From step 1. A shift can allow fewer, never more methods."
          >
            <div className="attendance-shift-method-tags">
              {['Biometric device', 'Web punch', 'Mobile app'].map((method) => (
                <StatusChip variant="info" key={method}>
                  {method}
                </StatusChip>
              ))}
            </div>
            <div className="attendance-shift-setting">
              <div>
                <strong>Use fewer methods for this shift</strong>
                <p>For example, only biometric for warehouse shifts.</p>
              </div>
              <ToggleSwitch
                {...register('useFewerMethods')}
                aria-label="Use fewer methods for this shift"
              />
            </div>
            {useFewerMethods ? (
              <div className="attendance-shift-method-options">
                <Checkbox {...register('biometric')} label="Biometric device" />
                <Checkbox {...register('webPunch')} label="Web punch" />
                <Checkbox {...register('mobileApp')} label="Mobile app" />
              </div>
            ) : null}
          </ShiftSection>

          <ShiftSection
            id="shift-coff"
            title="COFF Schedule Settings"
            description="Compensatory off earned for extra hours, by day band."
          >
            <div className="attendance-shift-setting">
              <div>
                <strong>Enable OT schedule</strong>
                <p>Turn on to track and pay overtime for this shift.</p>
              </div>
              <ToggleSwitch {...register('enableOvertime')} aria-label="Enable OT schedule" />
            </div>
            {enableOvertime ? (
              <div className="attendance-shift-fields">
                <ShiftSelectField
                  control={control}
                  name="overtimeStarts"
                  label="Starts after"
                  options={[
                    '30 minutes past shift end',
                    '15 minutes past shift end',
                    '60 minutes past shift end',
                  ].map((value) => ({ value, label: value }))}
                />
                <ShiftSelectField
                  control={control}
                  name="maxOvertime"
                  label="Most overtime per day"
                  options={['2 hours', '3 hours', '4 hours', '8 hours'].map((value) => ({
                    value,
                    label: value,
                  }))}
                />
                <ShiftSelectField
                  control={control}
                  name="overtimeApprover"
                  label="Approved by"
                  options={['Reporting manager', 'HR', 'Department head'].map((value) => ({
                    value,
                    label: value,
                  }))}
                />
                <ShiftSelectField
                  control={control}
                  name="overtimeBenefit"
                  label="Employees get"
                  hint="Comp off expires after 60 days."
                  options={['Pay or comp off, never both', 'Pay only', 'Comp off only'].map(
                    (value) => ({ value, label: value }),
                  )}
                />
                <ShiftSelectField
                  control={control}
                  name="holidayOvertime"
                  label="Overtime on a holiday"
                  className="attendance-shift-field--full"
                  options={[
                    'Counted separately, at its own rate',
                    'Use the regular overtime rate',
                  ].map((value) => ({ value, label: value }))}
                />
              </div>
            ) : null}
            <div className="attendance-shift-setting">
              <div>
                <strong>Enable COFF schedule</strong>
                <p>Turn on to configure comp-off eligibility below.</p>
              </div>
              <ToggleSwitch
                {...register('enableCoff')}
                className="attendance-coff-toggle"
                aria-label="Enable COFF schedule"
              />
            </div>
            {enableCoff ? <CoffSchedule control={control} register={register} /> : null}
          </ShiftSection>

          <footer className="attendance-shift-form-footer">
            <Button variant="secondary" onClick={onCancel}>
              Cancel
            </Button>
            <Button variant="secondary" onClick={handleSubmit(onSubmit)}>
              Save draft
            </Button>
            <Button type="submit" icon={<Icon icon={chevronRight} />} iconPosition="end">
              Save shift
            </Button>
          </footer>
        </div>
      </form>
    </>
  );
}

function CoffSchedule({ control, register }) {
  const bands = ['0.5 Day', '1 Day', '1.5 Day', '2 Day', '2.5 Day', '3 Day'];
  return (
    <div className="attendance-coff-grid">
      {['Regular Day', 'WO / PH'].map((group) => (
        <fieldset className="attendance-coff-table" key={group}>
          <legend>{group}</legend>
          <div className="attendance-coff-table__head">
            <span>Day band</span>
            <span>From (Min)</span>
            <span>To (Min)</span>
          </div>
          {bands.map((band) => (
            <div className="attendance-coff-table__row" key={band}>
              <Controller
                control={control}
                name="coffBands"
                render={({ field }) => (
                  <Checkbox
                    label={`For ${band}`}
                    checked={field.value.includes(`${group}-${band}`)}
                    onChange={(event) => {
                      const item = `${group}-${band}`;
                      field.onChange(
                        event.target.checked
                          ? [...field.value, item]
                          : field.value.filter((value) => value !== item),
                      );
                    }}
                  />
                )}
              />
              <TextInput
                aria-label={`${group} ${band} from minutes`}
                type="number"
                min="0"
                defaultValue="0"
                {...register(`coff-${group}-${band}-from`)}
              />
              <TextInput
                aria-label={`${group} ${band} to minutes`}
                type="number"
                min="0"
                defaultValue="0"
                {...register(`coff-${group}-${band}-to`)}
              />
            </div>
          ))}
        </fieldset>
      ))}
    </div>
  );
}

function ShiftProgress({ view, onBack, onNext }) {
  return (
    <section className="attendance-shift-progress" aria-label="Attendance setup step">
      <span className="attendance-context-icon" aria-hidden="true">
        <Icon icon={clock} />
      </span>
      <div className="attendance-shift-progress__title">
        <span>Step 2 of 5</span>
        <strong>Shifts and attendance rules</strong>
      </div>
      <div className="attendance-shift-progress__segments" aria-hidden="true">
        {[1, 2, 3, 4, 5].map((step) => (
          <span
            key={step}
            className={step === 1 ? 'is-complete' : step === 2 ? 'is-current' : ''}
          />
        ))}
      </div>
      {view === 'form' ? (
        <Button
          size="small"
          variant="secondary"
          icon={<Icon icon={chevronLeft} />}
          onClick={onBack}
        >
          All shifts
        </Button>
      ) : (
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
            Exceptions and requests
          </Button>
        </div>
      )}
    </section>
  );
}

export function AttendanceShiftRules({
  contextBar,
  organizationName,
  entityLabel,
  selectedEntityName,
  onBack,
  onNotice,
  onNext,
}) {
  const [view, setView] = useState('list');
  const [selectedShift, setSelectedShift] = useState(null);
  const shifts = sampleShifts;
  const visibleShifts = selectedEntityName
    ? shifts.filter((shift) => shift.entity === selectedEntityName)
    : shifts;

  const openEditor = (shift) => {
    setSelectedShift(shift ?? null);
    setView('form');
  };
  const notifyUnavailable = (action, shift) =>
    onNotice(`${action} ${shift.name} is not available in this preview.`);

  const columns = [
    {
      key: 'name',
      header: 'Shift',
      render: (shift) => (
        <span className="attendance-shift-table-name">
          <strong>{shift.name}</strong>
          <small>
            {shift.code} · {shift.listDetail}
          </small>
        </span>
      ),
    },
    { key: 'entity', header: 'Applies to', accessor: 'entity' },
    { key: 'timing', header: 'Timing', accessor: 'timing' },
    {
      key: 'workingDays',
      header: 'Working days',
      render: (shift) => (shift.type === 'Rotational' ? '6 days, rotating' : 'Mon to Fri'),
    },
    { key: 'lateAfter', header: 'Late after', accessor: 'lateAfter' },
    { key: 'overtime', header: 'Overtime', accessor: 'overtime' },
    {
      key: 'status',
      header: 'Status',
      render: (shift) => (
        <StatusChip
          className="attendance-shift-status"
          variant={shift.status === 'Ready' ? 'success' : 'neutral'}
        >
          {shift.status}
        </StatusChip>
      ),
    },
    {
      key: 'actions',
      header: <span className="sr-only">Actions</span>,
      render: (shift) => (
        <div className="attendance-shift-row-actions">
          <Button
            size="small"
            variant="text"
            aria-label={`Edit ${shift.name}`}
            onClick={() => openEditor(shift)}
          >
            <Icon icon={pencil} className="action-icon--edit" aria-hidden="true" />
          </Button>
          <Button
            size="small"
            variant="text"
            className="attendance-shift-delete"
            aria-label={`Delete ${shift.name}`}
            onClick={() => notifyUnavailable('Deleting', shift)}
          >
            <Icon icon={trash2} className="action-icon--delete" aria-hidden="true" />
          </Button>
        </div>
      ),
    },
  ];

  const templates = [
    {
      name: 'Fixed day',
      detail: '9:30 AM to 6:30 PM, 1h break, 10 min grace',
      shift: { name: '', code: '', type: 'Fixed', startTime: '09:30', endTime: '18:30' },
    },
    {
      name: 'Night',
      detail: 'Crosses midnight, counted on the start date',
      shift: { name: '', code: '', type: 'Night', startTime: '22:00', endTime: '07:00' },
    },
    {
      name: 'Rotational',
      detail: 'Weekly rotation between 2 or 3 timings',
      shift: { name: '', code: '', type: 'Rotational', startTime: '06:00', endTime: '14:00' },
    },
    {
      name: 'Flexible hours',
      detail: 'Any start time, with core hours if you need them',
      shift: { name: '', code: '', type: 'Flexible', startTime: '09:00', endTime: '18:00' },
    },
  ];

  return (
    <div className="attendance-shifts">
      <ShiftProgress
        view={view}
        onBack={view === 'form' ? () => setView('list') : onBack}
        onNext={onNext}
      />
      {contextBar}
      {view === 'list' ? (
        <>
          <header className="attendance-shifts-heading">
            <div>
              <h1>Shifts and attendance rules</h1>
              <p>3 shifts · 1 draft. Each shift holds its timing and the rules that go with it.</p>
            </div>
            <div className="attendance-shifts-heading__actions">
              <div className="attendance-shift-view-toggle" role="group" aria-label="Shift view">
                <Button
                  size="small"
                  variant="text"
                  aria-label="Form view"
                  aria-pressed="false"
                  icon={<Icon icon={layoutGrid} />}
                  onClick={() => openEditor(null)}
                ></Button>
                <Button
                  size="small"
                  variant="text"
                  aria-label="List view"
                  aria-pressed="true"
                  icon={<Icon icon={listIcon} />}
                ></Button>
              </div>
              <Button
                size="small"
                icon={<Icon icon={chevronRight} />}
                iconPosition="end"
                onClick={() => openEditor(null)}
              >
                Create shift
              </Button>
            </div>
          </header>

          <section
            className="attendance-shift-list-card"
            aria-labelledby="attendance-shift-list-title"
          >
            <header>
              <h2 id="attendance-shift-list-title">Shifts</h2>
              <p>
                Every employee needs a shift before go-live. You assign shifts through shift groups
                in step 5.
              </p>
            </header>
            <DataTable
              className="attendance-shift-table"
              caption="Shifts and attendance rules"
              columns={columns}
              rows={visibleShifts}
              rowKey="id"
            />
            <aside className="attendance-shift-info">
              <Icon icon={circleInfo} aria-hidden="true" />
              <p>
                <strong>Rules live inside each shift</strong>
                <span>
                  Grace, late and early marks, short hours, half day and overtime are set per shift,
                  so a night shift can have different rules from a day shift.
                </span>
              </p>
            </aside>
          </section>

          <section
            className="attendance-shift-templates"
            aria-labelledby="attendance-shift-templates-title"
          >
            <header>
              <h2 id="attendance-shift-templates-title">Start from a template</h2>
              <p>Templates fill in common timings and rules. You can change everything after.</p>
            </header>
            <div className="attendance-shift-templates__grid">
              {templates.map((template) => (
                <article key={template.name}>
                  <span className="attendance-shift-template-icon">
                    <Icon icon={clock} aria-hidden="true" />
                  </span>
                  <h3>{template.name}</h3>
                  <p>{template.detail}</p>
                  <Button
                    size="small"
                    variant="secondary"
                    onClick={() => openEditor(template.shift)}
                  >
                    Use template
                  </Button>
                </article>
              ))}
            </div>
          </section>

          <footer className="attendance-shifts-footer">
            <Button variant="secondary" onClick={onBack}>
              Go to overview
            </Button>
            <Button icon={<Icon icon={chevronRight} />} iconPosition="end" onClick={onNext}>
              Continue to Exceptions
            </Button>
          </footer>
        </>
      ) : (
        <ShiftForm
          key={selectedShift?.id ?? selectedShift?.type ?? 'new'}
          shift={selectedShift}
          organizationName={organizationName}
          entityLabel={entityLabel}
          onCancel={() => setView('list')}
          onNotice={onNotice}
        />
      )}
    </div>
  );
}
