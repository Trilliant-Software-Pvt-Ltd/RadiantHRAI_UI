import { useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Icon } from '@iconify/react';
import calendarDays from '@iconify-icons/lucide/calendar-days';
import check from '@iconify-icons/lucide/check';
import chevronLeft from '@iconify-icons/lucide/chevron-left';
import chevronRight from '@iconify-icons/lucide/chevron-right';
import copy from '@iconify-icons/lucide/copy';
import globe from '@iconify-icons/lucide/globe';
import layoutGrid from '@iconify-icons/lucide/layout-grid';
import listIcon from '@iconify-icons/lucide/list';
import pencil from '@iconify-icons/lucide/pencil';
import plus from '@iconify-icons/lucide/plus';
import trash2 from '@iconify-icons/lucide/trash-2';
import upload from '@iconify-icons/lucide/upload';
import { Drawer } from '@/shared/components/dialogs/Drawer';
import { CalendarPicker } from '@/shared/components/forms/CalendarPicker';
import { Select } from '@/shared/components/forms/Select';
import { TextInput } from '@/shared/components/forms/TextInput';
import { ToggleSwitch } from '@/shared/components/forms/ToggleSwitch';
import { DataTable } from '@/shared/components/tables/DataTable';
import { Button } from '@/shared/components/ui/Button';
import { StickySidebar } from '@/shared/components/ui/StickySidebar';
import { StatusChip } from '@/shared/components/ui/StatusChip';

const fixedHolidays = [
  { date: '2027-01-26', day: 'Tue', name: 'Republic Day', type: 'Public', fallsOn: 'Working day' },
  {
    date: '2027-03-22',
    day: 'Mon',
    name: 'Dhulivandan (Holi)',
    type: 'Regional',
    fallsOn: 'Working day',
  },
  { date: '2027-04-07', day: 'Wed', name: 'Gudi Padwa', type: 'Regional', fallsOn: 'Working day' },
  { date: '2027-05-01', day: 'Sat', name: 'Maharashtra Day', type: 'Regional', fallsOn: '' },
  { date: '2027-08-15', day: 'Sun', name: 'Independence Day', type: 'Public', fallsOn: '' },
  {
    date: '2027-09-04',
    day: 'Sat',
    name: 'Ganesh Chaturthi',
    type: 'Regional',
    fallsOn: '',
  },
  { date: '2027-10-02', day: 'Sat', name: 'Gandhi Jayanti', type: 'Public', fallsOn: '' },
  { date: '2027-10-09', day: 'Sat', name: 'Dussehra', type: 'Regional', fallsOn: '' },
  {
    date: '2027-10-29',
    day: 'Fri',
    name: 'Diwali, Laxmi Pujan',
    type: 'Public',
    fallsOn: 'Working day',
  },
  { date: '2027-12-25', day: 'Sat', name: 'Christmas', type: 'Public', fallsOn: '' },
];

const optionalHolidays = [
  {
    date: '2027-01-14',
    day: 'Thu',
    name: 'Makar Sankranti',
    type: 'Optional',
    fallsOn: 'Working day',
  },
  {
    date: '2027-03-10',
    day: 'Wed',
    name: 'Eid ul-Fitr',
    type: 'Optional',
    fallsOn: 'Working day',
  },
  {
    date: '2027-03-26',
    day: 'Fri',
    name: 'Good Friday',
    type: 'Optional',
    fallsOn: 'Working day',
  },
  {
    date: '2027-11-14',
    day: 'Sun',
    name: 'Guru Nanak Jayanti',
    type: 'Optional',
    fallsOn: '',
  },
];

const calendarRows = [
  {
    name: 'Corporate 2027',
    organization: 'Northwind Logistics',
    state: 'Maharashtra',
    entities: 'Pimpri-Chinchwad, Kharadi',
    fixed: '10',
    optional: 'Pick 2 of 4',
    days: '12 days',
    status: 'Ready',
  },
  {
    name: 'Warehouse 2027',
    organization: 'Northwind Logistics',
    state: 'Maharashtra',
    entities: 'Hinjewadi',
    fixed: '11',
    optional: 'Pick 2 of 4',
    days: '13 days',
    status: 'Ready',
  },
];

const holidaySchema = z.object({
  name: z.string().trim().min(1, 'Enter a holiday name.'),
  date: z.string().min(1, 'Choose a date.'),
  type: z.string().min(1, 'Select a holiday type.'),
  appliesTo: z.string().min(1, 'Select where this holiday applies.'),
  repeats: z.boolean(),
  optional: z.boolean(),
});

const createCalendarSchema = z.object({
  name: z.string().trim().min(1, 'Enter a calendar name.'),
  year: z.string().min(1, 'Select a year.'),
  appliesTo: z.string().min(1, 'Select where this calendar applies.'),
  country: z.string().min(1, 'Select a country.'),
  region: z.string().min(1, 'Select a state or region.'),
  template: z.string().min(1, 'Select a starting template.'),
});

function SetupProgress({ isForm, onBack, onNext, onShowCalendars }) {
  return (
    <section className="attendance-shift-progress" aria-label="Attendance setup step">
      <span className="attendance-context-icon" aria-hidden="true">
        <Icon icon={calendarDays} />
      </span>
      <div className="attendance-shift-progress__title">
        <span>Step 4 of 5</span>
        <strong>Holiday calendar</strong>
      </div>
      <div className="attendance-shift-progress__segments" aria-hidden="true">
        {[1, 2, 3, 4, 5].map((step) => (
          <span key={step} className={step < 4 ? 'is-complete' : step === 4 ? 'is-current' : ''} />
        ))}
      </div>
      <div className="attendance-shift-progress__actions">
        <Button
          size="small"
          variant="secondary"
          className="attendance-holiday-outline"
          icon={<Icon icon={chevronLeft} />}
          onClick={isForm ? onShowCalendars : onBack}
        >
          {isForm ? 'All calendars' : 'Setup overview'}
        </Button>
        {isForm ? null : (
          <Button
            size="small"
            icon={<Icon icon={chevronRight} />}
            iconPosition="end"
            onClick={onNext}
          >
            Shift groups
          </Button>
        )}
      </div>
    </section>
  );
}

function CalendarViewToggle({ view, onChange }) {
  return (
    <div className="attendance-holiday-segmented" role="group" aria-label="Holiday calendar view">
      <Button
        variant="text"
        aria-pressed={view === 'form'}
        icon={<Icon icon={layoutGrid} />}
        onClick={() => onChange('form')}
      >
        
      </Button>
      <Button
        variant="text"
        aria-pressed={view === 'list'}
        icon={<Icon icon={listIcon} />}
        onClick={() => onChange('list')}
      >
        
      </Button>
    </div>
  );
}

function HolidayBadge({ type }) {
  const variant = type === 'Public' ? 'success' : type === 'Optional' ? 'warning' : 'info';
  return (
    <StatusChip
      className="attendance-holiday-type"
      variant={variant}
      icon={<span className="attendance-holiday-dot" />}
    >
      {type}
    </StatusChip>
  );
}

function CalendarTable({ rows, onEdit, onDelete, caption }) {
  const columns = [
    {
      key: 'date',
      header: 'Date',
      render: (row) => {
        const [year, month, day] = row.date.split('-');
        return `${day}/${month}/${year}`;
      },
    },
    { key: 'day', header: 'Day', accessor: 'day' },
    {
      key: 'name',
      header: 'Holiday',
      render: (row) => <strong className="attendance-holiday-name">{row.name}</strong>,
    },
    { key: 'type', header: 'Type', render: (row) => <HolidayBadge type={row.type} /> },
    {
      key: 'fallsOn',
      header: 'Falls on',
      render: (row) => (
        <span className={`attendance-holiday-falls${row.fallsOn ? '' : ' is-off'}`}>
          {row.fallsOn || 'not a working day'}
        </span>
      ),
    },
    {
      key: 'actions',
      header: <span className="sr-only">Actions</span>,
      render: (row) => (
        <div className="attendance-holiday-row-actions">
          <Button
            size="small"
            variant="text"
            aria-label={`Edit ${row.name}`}
            onClick={() => onEdit(row)}
          >
            <Icon icon={pencil} aria-hidden="true" />
          </Button>
          <Button
            size="small"
            variant="text"
            className="attendance-holiday-delete"
            aria-label={`Delete ${row.name}`}
            onClick={() => onDelete(row)}
          >
            <Icon icon={trash2} aria-hidden="true" />
          </Button>
        </div>
      ),
    },
  ];

  return (
    <DataTable
      className="attendance-holiday-table"
      caption={caption}
      columns={columns}
      rows={rows}
      rowKey="name"
    />
  );
}

function CalendarDetails({ register, control, errors, organizationName }) {
  return (
    <section
      className="attendance-holiday-section"
      id="calendar-details"
      aria-labelledby="calendar-details-title"
    >
      <header className="attendance-holiday-section__header">
        <div>
          <h2 id="calendar-details-title">Calendar details</h2>
          <p>Who follows this calendar.</p>
        </div>
      </header>
      <div className="attendance-holiday-section__body attendance-holiday-fields">
        <Select
          label="Organization"
          required
          placeholder=""
          value={organizationName}
          options={[{ value: organizationName, label: organizationName }]}
        />
        <Controller
          control={control}
          name="entities"
          render={({ field }) => (
            <Select
              {...field}
              label="Entities"
              required
              placeholder=""
              hint="Hinjewadi already has Warehouse 2027."
              options={[
                { value: 'Pimpri-Chinchwad, Kharadi', label: 'Pimpri-Chinchwad, Kharadi' },
                { value: 'Hinjewadi', label: 'Hinjewadi' },
                { value: 'All entities', label: 'All entities' },
              ]}
            />
          )}
        />
        <TextInput
          label="Calendar name"
          required
          {...register('name')}
          error={errors.name?.message}
        />
        <div className="attendance-holiday-year-field">
          <Controller
            control={control}
            name="year"
            render={({ field }) => (
              <Select
                {...field}
                label="Year"
                required
                placeholder=""
                hint="January to December."
                options={[{ value: '2027', label: '2027' }]}
              />
            )}
          />
          <Icon icon={calendarDays} aria-hidden="true" />
        </div>
        <Controller
          control={control}
          name="countryState"
          render={({ field }) => (
            <Select
              {...field}
              label="Country and state"
              required
              placeholder=""
              options={[{ value: 'India, Maharashtra', label: 'India, Maharashtra' }]}
            />
          )}
        />
        <Controller
          control={control}
          name="appliesTo"
          render={({ field }) => (
            <Select
              {...field}
              label="Sites"
              placeholder=""
              hint="Pick sites only if one is different."
              options={[
                { value: 'All sites in these entities', label: 'All sites in these entities' },
              ]}
            />
          )}
        />
      </div>
    </section>
  );
}

function HolidayMonth({ year, month, holidays, onSelectDate }) {
  const monthDate = new Date(year, month, 1);
  const firstDay = monthDate.getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cellCount = Math.ceil((firstDay + daysInMonth) / 7) * 7;
  const cells = Array.from({ length: cellCount }, (_, index) => {
    const day = index - firstDay + 1;
    return day > 0 && day <= daysInMonth ? day : null;
  });
  const holidayByDate = new Map(holidays.map((holiday) => [holiday.date, holiday]));

  return (
    <article className="attendance-holiday-month">
      <h3>{monthDate.toLocaleString('en', { month: 'long' })}</h3>
      <div className="attendance-holiday-month__grid">
        {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((day, index) => (
          <span className="attendance-holiday-month__weekday" key={`${day}-${index}`}>
            {day}
          </span>
        ))}
        {cells.map((day, index) => {
          if (!day)
            return <span className="attendance-holiday-month__empty" key={`empty-${index}`} />;
          const date = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
          const holiday = holidayByDate.get(date);
          return (
            <button
              type="button"
              key={date}
              className={holiday ? 'is-holiday' : ''}
              aria-label={holiday ? `${holiday.name}, ${date}` : `Add holiday on ${date}`}
              title={holiday?.name}
              onClick={() => onSelectDate(date)}
            >
              {day}
            </button>
          );
        })}
      </div>
    </article>
  );
}

function HolidayYear({ year, onSelectDate }) {
  const holidays = [...fixedHolidays, ...optionalHolidays];
  return (
    <div className="attendance-holiday-year" aria-label={`${year} holiday calendar`}>
      {Array.from({ length: 12 }, (_, month) => (
        <HolidayMonth
          key={month}
          year={Number(year)}
          month={month}
          holidays={holidays}
          onSelectDate={onSelectDate}
        />
      ))}
    </div>
  );
}

function HolidayRules({ control }) {
  return (
    <section
      className="attendance-holiday-section"
      id="holiday-rules"
      aria-labelledby="holiday-rules-title"
    >
      <header className="attendance-holiday-section__header">
        <div>
          <h2 id="holiday-rules-title">Holiday rules</h2>
          <p>How these days are treated.</p>
        </div>
      </header>
      <div className="attendance-holiday-section__body attendance-holiday-fields">
        <Controller
          control={control}
          name="optionalCount"
          render={({ field }) => (
            <Select
              {...field}
              label="Optional holidays each employee can pick"
              required
              placeholder=""
              options={['1', '2', '3', '4'].map((count) => ({
                value: count,
                label: `${count} per year`,
              }))}
            />
          )}
        />
        <Controller
          control={control}
          name="pickBy"
          render={({ field }) => (
            <CalendarPicker
              {...field}
              label="Pick them by"
              hint="After this date HR can still change them."
            />
          )}
        />
        <Controller
          control={control}
          name="nonWorkingDay"
          render={({ field }) => (
            <Select
              {...field}
              label="If a holiday is not a working day for the shift"
              placeholder=""
              hint="Or give a comp off instead."
              options={[
                { value: 'No extra day off', label: 'No extra day off' },
                { value: 'Give a comp off', label: 'Give a comp off' },
              ]}
            />
          )}
        />
        <Controller
          control={control}
          name="holidayWork"
          render={({ field }) => (
            <Select
              {...field}
              label="Working on a holiday"
              placeholder=""
              hint="Uses the overtime rules of the shift."
              options={[
                {
                  value: 'Comp off or holiday overtime',
                  label: 'Comp off or holiday overtime',
                },
                { value: 'Mark as holiday work', label: 'Mark as holiday work' },
              ]}
            />
          )}
        />
        <div className="attendance-holiday-notify">
          <div>
            <strong>Tell employees when a date changes</strong>
            <p>They get a message in the app and by email.</p>
          </div>
          <Controller
            control={control}
            name="notifyEmployees"
            render={({ field }) => (
              <ToggleSwitch
                checked={field.value}
                onChange={field.onChange}
                aria-label="Tell employees when a date changes"
              />
            )}
          />
        </div>
      </div>
    </section>
  );
}

function AddHolidayDrawer({ initialHoliday, onClose, onSave }) {
  const isEditing = Boolean(initialHoliday?.name);
  const {
    control,
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(holidaySchema),
    defaultValues: {
      name: initialHoliday?.name ?? '',
      date: initialHoliday?.date ?? '2027-01-26',
      type: initialHoliday?.type ?? 'Public / Gazetted',
      appliesTo: initialHoliday?.appliesTo ?? 'All sites in this calendar',
      repeats: true,
      optional: initialHoliday?.type === 'Optional',
    },
  });

  return (
    <Drawer
      open
      title={isEditing ? 'Edit holiday' : 'Add holiday'}
      description="Add a holiday to this calendar."
      onClose={onClose}
      backdropClassName="attendance-holiday-drawer-backdrop"
    >
      <form
        className="attendance-holiday-drawer-form"
        aria-label="Add holiday"
        noValidate
        onSubmit={handleSubmit(onSave)}
      >
        <TextInput
          label="Holiday name"
          required
          {...register('name')}
          error={errors.name?.message}
        />
        <div className="attendance-holiday-drawer-fields">
          <Controller
            control={control}
            name="date"
            render={({ field }) => (
              <CalendarPicker {...field} label="Date" required error={errors.date?.message} />
            )}
          />
          <Controller
            control={control}
            name="type"
            render={({ field }) => (
              <Select
                {...field}
                label="Holiday type"
                required
                placeholder=""
                options={[
                  { value: 'Public / Gazetted', label: 'Public / Gazetted' },
                  { value: 'Regional', label: 'Regional' },
                  { value: 'Optional', label: 'Optional' },
                ]}
              />
            )}
          />
        </div>
        <Controller
          control={control}
          name="appliesTo"
          render={({ field }) => (
            <Select
              {...field}
              label="Applies to"
              required
              placeholder=""
              options={[
                { value: 'All sites in this calendar', label: 'All sites in this calendar' },
                { value: 'Selected sites', label: 'Selected sites' },
              ]}
            />
          )}
        />
        <div className="attendance-holiday-drawer-toggle">
          <span>Repeats every year</span>
          <Controller
            control={control}
            name="repeats"
            render={({ field }) => (
              <ToggleSwitch
                checked={field.value}
                onChange={field.onChange}
                aria-label="Repeats every year"
              />
            )}
          />
        </div>
        <div className="attendance-holiday-drawer-toggle">
          <span>Optional holiday (employee can pick)</span>
          <Controller
            control={control}
            name="optional"
            render={({ field }) => (
              <ToggleSwitch
                checked={field.value}
                onChange={field.onChange}
                aria-label="Optional holiday (employee can pick)"
              />
            )}
          />
        </div>
        <footer className="attendance-holiday-drawer-actions">
          <Button variant="secondary" type="button" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit">{isEditing ? 'Save changes' : 'Save holiday'}</Button>
        </footer>
      </form>
    </Drawer>
  );
}

function CreateCalendarDrawer({ onClose, onSave }) {
  const {
    control,
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(createCalendarSchema),
    defaultValues: {
      name: 'Corporate 2027',
      year: '2027',
      appliesTo: 'All entities',
      country: 'India',
      region: 'Maharashtra',
      template: 'Maharashtra 2027 state holiday list',
    },
  });

  return (
    <Drawer
      open
      title="Create calendar"
      description="Create a holiday calendar for an organization or entity."
      onClose={onClose}
      backdropClassName="attendance-holiday-drawer-backdrop"
    >
      <form
        className="attendance-holiday-drawer-form"
        aria-label="Create calendar"
        noValidate
        onSubmit={handleSubmit(onSave)}
      >
        <TextInput
          label="Calendar name"
          required
          {...register('name')}
          error={errors.name?.message}
        />
        <div className="attendance-holiday-drawer-fields">
          <Controller
            control={control}
            name="year"
            render={({ field }) => (
              <Select
                {...field}
                label="Year"
                required
                placeholder=""
                options={[{ value: '2027', label: '2027' }]}
              />
            )}
          />
          <Controller
            control={control}
            name="appliesTo"
            render={({ field }) => (
              <Select
                {...field}
                label="Applies to"
                required
                placeholder=""
                options={[
                  { value: 'All entities', label: 'All entities' },
                  { value: 'Selected entities', label: 'Selected entities' },
                ]}
              />
            )}
          />
        </div>
        <div className="attendance-holiday-drawer-fields">
          <Controller
            control={control}
            name="country"
            render={({ field }) => (
              <Select
                {...field}
                label="Country"
                required
                placeholder=""
                options={[{ value: 'India', label: 'India' }]}
              />
            )}
          />
          <Controller
            control={control}
            name="region"
            render={({ field }) => (
              <Select
                {...field}
                label="State / region"
                required
                placeholder=""
                options={[{ value: 'Maharashtra', label: 'Maharashtra' }]}
              />
            )}
          />
        </div>
        <Controller
          control={control}
          name="template"
          render={({ field }) => (
            <Select
              {...field}
              label="Start from"
              required
              placeholder=""
              options={[
                {
                  value: 'Maharashtra 2027 state holiday list',
                  label: 'Maharashtra 2027 state holiday list',
                },
                { value: 'Another calendar', label: 'Another calendar' },
                { value: 'Blank calendar', label: 'Blank calendar' },
              ]}
            />
          )}
        />
        <footer className="attendance-holiday-drawer-actions">
          <Button variant="secondary" type="button" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit">Create calendar</Button>
        </footer>
      </form>
    </Drawer>
  );
}

function ImportReviewDrawer({ onClose, onImport }) {
  return (
    <Drawer
      open
      title="Review holiday import"
      description="Check the spreadsheet preview before importing."
      onClose={onClose}
      backdropClassName="attendance-holiday-drawer-backdrop"
    >
      <div className="attendance-holiday-import">
        <div className="attendance-holiday-import__summary">
          <strong>14 holidays found</strong>
          <span>12 ready to import · 2 need review</span>
        </div>
        <p>This is a sample review only. No spreadsheet is uploaded or imported in this preview.</p>
        <div className="attendance-holiday-import__status">
          <StatusChip variant="success">12 ready</StatusChip>
          <StatusChip variant="warning">2 need review</StatusChip>
        </div>
        <footer className="attendance-holiday-drawer-actions">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={onImport}>Import 12 ready</Button>
        </footer>
      </div>
    </Drawer>
  );
}

export function AttendanceHolidayCalendars({
  contextBar,
  organizationName,
  onBack,
  onNext,
  onNotice,
}) {
  const [view, setView] = useState('list');
  const [calendarView, setCalendarView] = useState('list');
  const [calendarName, setCalendarName] = useState('Corporate 2027');
  const [activeSection, setActiveSection] = useState('holidays');
  const [holidayDrawer, setHolidayDrawer] = useState(null);
  const [createDrawerOpen, setCreateDrawerOpen] = useState(false);
  const [importDrawerOpen, setImportDrawerOpen] = useState(false);
  const {
    control,
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(
      z.object({
        name: z.string().trim().min(1, 'Enter a calendar name.'),
        year: z.string().min(1),
        countryState: z.string().min(1),
        entities: z.string().min(1),
        appliesTo: z.string().min(1),
        optionalCount: z.string().min(1),
        pickBy: z.string(),
        nonWorkingDay: z.string().min(1),
        holidayWork: z.string().min(1),
        notifyEmployees: z.boolean(),
      }),
    ),
    defaultValues: {
      name: calendarName,
      year: '2027',
      countryState: 'India, Maharashtra',
      entities: 'Pimpri-Chinchwad, Kharadi',
      appliesTo: 'All sites in these entities',
      optionalCount: '2',
      pickBy: '2027-01-31',
      nonWorkingDay: 'No extra day off',
      holidayWork: 'Comp off or holiday overtime',
      notifyEmployees: true,
    },
  });
  const displayedCalendarName = useWatch({ control, name: 'name' });
  const detailsComplete = Boolean(displayedCalendarName?.trim());
  const openEditor = (name = 'Corporate 2027') => {
    setCalendarName(name);
    setValue('name', name);
    setView('form');
    setCalendarView('list');
  };
  const saveCalendar = handleSubmit(() => {
    onNotice('Preview only: no holiday calendar settings were saved.');
    setView('list');
  });
  const saveDraft = () => {
    onNotice('Preview only: no holiday calendar settings were saved.');
    setView('list');
  };
  const onDeleteHoliday = (holiday) =>
    onNotice(`Deleting ${holiday.name} is not available in this preview.`);
  const holidayColumns = [
    {
      key: 'name',
      header: 'Calendar',
      render: (row) => (
        <span className="attendance-holiday-calendar-name">
          <strong>{row.name}</strong>
          <small>{row.state}</small>
        </span>
      ),
    },
    { key: 'organization', header: 'Organization', accessor: 'organization' },
    { key: 'entities', header: 'Entities', accessor: 'entities' },
    { key: 'fixed', header: 'Fixed', accessor: 'fixed' },
    { key: 'optional', header: 'Optional', accessor: 'optional' },
    { key: 'days', header: 'Per employee', accessor: 'days' },
    {
      key: 'status',
      header: 'Status',
      render: (row) => (
        <StatusChip variant="success" icon={<span className="attendance-holiday-dot" />}>
          {row.status}
        </StatusChip>
      ),
    },
    {
      key: 'actions',
      header: <span className="sr-only">Actions</span>,
      render: (row) => (
        <div className="attendance-holiday-row-actions">
          <Button
            size="small"
            variant="text"
            aria-label={`Edit ${row.name}`}
            onClick={() => openEditor(row.name)}
          >
            <Icon icon={pencil} aria-hidden="true" />
          </Button>
          <Button
            size="small"
            variant="text"
            className="attendance-holiday-delete"
            aria-label={`Delete ${row.name}`}
            onClick={() => onNotice(`Deleting ${row.name} is not available in this preview.`)}
          >
            <Icon icon={trash2} aria-hidden="true" />
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="attendance-holiday-calendars">
      <SetupProgress
        isForm={view === 'form'}
        onBack={onBack}
        onNext={onNext}
        onShowCalendars={() => setView('list')}
      />
      {view === 'list' ? (
        <>
          {contextBar}
          <header className="attendance-holiday-heading">
            <div>
              <h1>Holiday calendar</h1>
              <p>2 holiday calendars and 4 leave types for 2027</p>
            </div>
            <div className="attendance-holiday-heading__actions">
              <CalendarViewToggle
                view="list"
                onChange={(nextView) => {
                  if (nextView === 'form') openEditor();
                }}
              />
              <Button
                variant="secondary"
                className="attendance-holiday-outline"
                icon={<Icon icon={upload} />}
                onClick={() => setImportDrawerOpen(true)}
              >
                Import
              </Button>
              <Button icon={<Icon icon={plus} />} onClick={() => setCreateDrawerOpen(true)}>
                Create calendar
              </Button>
            </div>
          </header>
          <section
            className="attendance-holiday-templates"
            aria-labelledby="holiday-templates-title"
          >
            <header>
              <div>
                <h2 id="holiday-templates-title">Start from</h2>
                <p>Each option opens as a draft. Nothing is saved until you check it.</p>
              </div>
            </header>
            <div className="attendance-holiday-templates__grid">
              {[
                {
                  icon: globe,
                  title: 'State holiday list',
                  text: 'Maharashtra 2027, 14 days. Remove what you do not follow.',
                  action: 'Use list',
                  label: 'Use list for Maharashtra 2027',
                  onClick: () => openEditor('Maharashtra 2027'),
                },
                {
                  icon: copy,
                  title: 'Another calendar',
                  text: 'Copy one you already made and change the entities.',
                  action: 'Copy',
                  label: 'Copy a calendar',
                  onClick: () => openEditor('Copy of Corporate 2027'),
                },
                {
                  icon: upload,
                  title: 'Spreadsheet',
                  text: 'Date, name and type. AI assist maps the columns.',
                  action: 'Import',
                  label: 'Import spreadsheet',
                  onClick: () => setImportDrawerOpen(true),
                },
              ].map((template) => (
                <article key={template.title}>
                  <span className="attendance-holiday-template-icon">
                    <Icon icon={template.icon} aria-hidden="true" />
                  </span>
                  <strong>{template.title}</strong>
                  <p>{template.text}</p>
                  <Button
                    size="small"
                    variant="secondary"
                    className="attendance-holiday-outline"
                    aria-label={template.label}
                    onClick={template.onClick}
                  >
                    {template.action}
                  </Button>
                </article>
              ))}
            </div>
          </section>
          <section
            className="attendance-holiday-list-card"
            aria-labelledby="holiday-calendars-title"
          >
            <header>
              <div>
                <h2 id="holiday-calendars-title">Calendars for 2027</h2>
                <p>
                  Shift groups pick one of these in step 5. Employees see their holidays in the app
                  after go-live.
                </p>
              </div>
              <Select
                aria-label="Calendar year"
                placeholder=""
                value="2027"
                options={[{ value: '2027', label: '2027' }]}
              />
            </header>
            <div className="attendance-holiday-list-card__body">
              <DataTable
                className="attendance-holiday-overview-table"
                caption="Holiday calendars"
                columns={holidayColumns}
                rows={calendarRows}
                rowKey="name"
              />
            </div>
          </section>
          <footer className="attendance-holiday-footer">
            <Button variant="secondary" className="attendance-holiday-outline" onClick={onBack}>
              Go to overview
            </Button>
            <Button icon={<Icon icon={chevronRight} />} iconPosition="end" onClick={onNext}>
              Continue to Shift groups
            </Button>
          </footer>
        </>
      ) : (
        <>
          <header className="attendance-holiday-heading attendance-holiday-editor-heading">
            <div>
              <h1>{displayedCalendarName || calendarName}</h1>
              <p>Draft · Preview data; changes are not saved.</p>
            </div>
            <div className="attendance-holiday-heading__actions">
              <CalendarViewToggle
                view="form"
                onChange={(nextView) => {
                  if (nextView === 'list') setView('list');
                }}
              />
              <Button variant="secondary" onClick={() => setView('list')}>
                Cancel
              </Button>
              <Button
                variant="secondary"
                className="attendance-holiday-outline"
                onClick={saveDraft}
              >
                Save draft
              </Button>
            </div>
          </header>
          <form className="attendance-holiday-form" onSubmit={(event) => event.preventDefault()}>
            <StickySidebar
              as="nav"
              breakpoint={1000}
              className="attendance-holiday-nav"
              aria-label="Holiday calendar sections"
            >
              <span>{detailsComplete ? 1 : 0} of 3 sections complete</span>
              {[
                ['calendar-details', 'Calendar details'],
                ['holidays', 'Holidays'],
                ['holiday-rules', 'Holiday rules'],
              ].map(([id, label]) => {
                const complete = id === 'calendar-details' && detailsComplete;
                return (
                  <a
                    key={id}
                    href={`#${id}`}
                    className={[
                      activeSection === id ? 'is-active' : '',
                      complete ? 'is-complete' : '',
                    ].join(' ')}
                    onClick={() => setActiveSection(id)}
                  >
                    <span className="attendance-holiday-nav__marker" aria-hidden="true">
                      {complete ? <Icon icon={check} /> : null}
                    </span>
                    {label}
                  </a>
                );
              })}
            </StickySidebar>
            <div className="attendance-holiday-sections">
              <CalendarDetails
                register={register}
                control={control}
                errors={errors}
                organizationName={organizationName}
              />
              <section
                className="attendance-holiday-section"
                id="holidays"
                aria-labelledby="holidays-title"
              >
                <header className="attendance-holiday-section__header">
                  <div>
                    <h2 id="holidays-title">Holidays</h2>
                    <p>
                      10 fixed holidays and 4 optional ones. Check festival dates against the state
                      list.
                    </p>
                  </div>
                  <div className="attendance-holiday-list-actions">
                    <div
                      className="attendance-holiday-segmented attendance-holiday-segmented--small"
                      role="group"
                      aria-label="Holiday view"
                    >
                      <Button
                        size="small"
                        variant="text"
                        aria-pressed={calendarView === 'list'}
                        onClick={() => setCalendarView('list')}
                      >
                        List
                      </Button>
                      <Button
                        size="small"
                        variant="text"
                        aria-pressed={calendarView === 'year'}
                        onClick={() => setCalendarView('year')}
                      >
                        Year
                      </Button>
                    </div>
                    {calendarView === 'list' ? (
                      <Button
                        variant="secondary"
                        className="attendance-holiday-outline"
                        icon={<Icon icon={plus} />}
                        onClick={() => setHolidayDrawer({ date: '2027-01-26' })}
                      >
                        Add holiday
                      </Button>
                    ) : null}
                  </div>
                </header>
                {calendarView === 'list' ? (
                  <div className="attendance-holiday-tables">
                    <CalendarTable
                      rows={fixedHolidays}
                      caption="Fixed holidays"
                      onEdit={(holiday) => setHolidayDrawer(holiday)}
                      onDelete={onDeleteHoliday}
                    />
                    <section aria-labelledby="optional-holidays-title">
                      <h3 id="optional-holidays-title">
                        Optional holidays · each employee picks 2 of 4
                      </h3>
                      <CalendarTable
                        rows={optionalHolidays}
                        caption="Optional holidays"
                        onEdit={(holiday) => setHolidayDrawer(holiday)}
                        onDelete={onDeleteHoliday}
                      />
                    </section>
                  </div>
                ) : (
                  <div className="attendance-holiday-year-panel">
                    <div className="attendance-holiday-year-panel__header">
                      <div>
                        <strong>2027 calendar</strong>
                        <span>Choose a date to add a holiday.</span>
                      </div>
                    </div>
                    <HolidayYear year="2027" onSelectDate={(date) => setHolidayDrawer({ date })} />
                  </div>
                )}
              </section>
              <HolidayRules control={control} />
            </div>
          </form>
          <footer className="attendance-holiday-footer">
            <Button variant="secondary" onClick={() => setView('list')}>
              Cancel
            </Button>
            <Button variant="secondary" className="attendance-holiday-outline" onClick={saveDraft}>
              Save draft
            </Button>
            <Button onClick={saveCalendar}>Save calendar</Button>
          </footer>
        </>
      )}
      {holidayDrawer ? (
        <AddHolidayDrawer
          initialHoliday={holidayDrawer}
          onClose={() => setHolidayDrawer(null)}
          onSave={(holiday) => {
            setHolidayDrawer(null);
            onNotice(`Preview only: ${holiday.name} was not saved to the calendar.`);
          }}
        />
      ) : null}
      {createDrawerOpen ? (
        <CreateCalendarDrawer
          onClose={() => setCreateDrawerOpen(false)}
          onSave={(calendar) => {
            setCreateDrawerOpen(false);
            onNotice(`Preview only: ${calendar.name} was not created.`);
          }}
        />
      ) : null}
      {importDrawerOpen ? (
        <ImportReviewDrawer
          onClose={() => setImportDrawerOpen(false)}
          onImport={() => {
            setImportDrawerOpen(false);
            onNotice('Preview only: no holidays were imported.');
          }}
        />
      ) : null}
    </div>
  );
}
