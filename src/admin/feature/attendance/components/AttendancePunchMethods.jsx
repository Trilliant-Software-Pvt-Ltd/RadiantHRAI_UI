import { useEffect, useRef, useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Icon } from '@iconify/react';
import check from '@iconify-icons/lucide/check';
import chevronLeft from '@iconify-icons/lucide/chevron-left';
import chevronRight from '@iconify-icons/lucide/chevron-right';
import fingerprint from '@iconify-icons/lucide/fingerprint';
import layoutGrid from '@iconify-icons/lucide/layout-grid';
import listIcon from '@iconify-icons/lucide/list';
import calendarDays from '@iconify-icons/lucide/calendar-days';
import upload from '@iconify-icons/lucide/upload';
import globe from '@iconify-icons/lucide/globe';
import smartphone from '@iconify-icons/lucide/smartphone';
import qrCode from '@iconify-icons/lucide/qr-code';
import network from '@iconify-icons/lucide/network';
import pencil from '@iconify-icons/lucide/pencil';
import trash2 from '@iconify-icons/lucide/trash-2';
import circleInfo from '@iconify-icons/lucide/info';
import { Drawer } from '@/shared/components/dialogs/Drawer';
import { Select } from '@/shared/components/forms/Select';
import { TextInput } from '@/shared/components/forms/TextInput';
import { ToggleSwitch } from '@/shared/components/forms/ToggleSwitch';
import { DataTable } from '@/shared/components/tables/DataTable';
import { Button } from '@/shared/components/ui/Button';
import { StickySidebar } from '@/shared/components/ui/StickySidebar';
import { StatusChip } from '@/shared/components/ui/StatusChip';

const sampleMethods = [
  {
    name: 'Main gate biometric',
    type: 'Biometric',
    appliesTo: 'All entities',
    verification: 'Fingerprint + face',
    serial: 'BIO-4821',
    status: 'Live',
  },
  {
    name: 'Head office Wi-Fi web',
    type: 'Web',
    appliesTo: 'Office staff',
    verification: 'Browser punch on office network',
    serial: '—',
    status: 'Live',
  },
  {
    name: 'Lobby kiosk',
    type: 'Kiosk',
    appliesTo: 'Head office',
    verification: 'Shared tablet at reception',
    serial: 'KSK-1190',
    status: 'Live',
  },
  {
    name: 'Field QR check-in',
    type: 'QR code',
    appliesTo: 'Field team',
    verification: 'Scan site QR to punch',
    serial: '—',
    status: 'Live',
  },
  {
    name: 'Field staff mobile',
    type: 'Mobile GPS',
    appliesTo: 'Field team',
    verification: 'GPS + selfie on the app',
    serial: '—',
    status: 'Draft',
  },
];

const captureMethods = [
  {
    id: 'biometric',
    name: 'Biometric device',
    detail: 'Fingerprint or face readers at your sites. Add them under Devices.',
    icon: fingerprint,
  },
  {
    id: 'web',
    name: 'Web punch',
    detail: 'Punch from a browser on a laptop or desktop.',
    icon: globe,
  },
  {
    id: 'mobile',
    name: 'Mobile app',
    detail: 'Punch from the Radiant HR app on Android or iOS.',
    icon: smartphone,
  },
  {
    id: 'qr',
    name: 'QR code',
    detail: 'Employees scan a code shown at the site. The code changes every 30 seconds.',
    icon: qrCode,
  },
  {
    id: 'api',
    name: 'Other systems (API)',
    detail: 'Access cards, turnstiles or another tool that sends punches.',
    icon: network,
  },
];

const recordingOptions = [
  {
    id: 'punch',
    title: 'Employees punch in and out',
    description:
      'Biometric, web, mobile or QR. Needed for late marks, short hours, overtime and missing punch rules.',
    icon: fingerprint,
    badge: 'Recommended',
  },
  {
    id: 'exceptions',
    title: 'No punching, mark exceptions only',
    description: 'Everyone is present on working days unless a leave or an absence is recorded.',
    icon: calendarDays,
    badge: 'PM to confirm',
  },
  {
    id: 'import',
    title: 'Import from another system',
    description: 'Upload daily or monthly attendance from a spreadsheet or another tool.',
    icon: upload,
    badge: 'PM to confirm',
  },
];

const sampleSites = [
  {
    name: 'Pune Head Office',
    detail: 'PHO · Senapati Bapat Road',
    entity: 'Pimpri-Chinchwad',
    boundary: '200 m',
    location: 'On map',
  },
  {
    name: 'Kharadi Office',
    detail: 'KHR · EON Free Zone',
    entity: 'Kharadi',
    boundary: '150 m',
    location: 'On map',
  },
  {
    name: 'Hinjewadi Warehouse',
    detail: 'HJW · Address only',
    entity: 'Hinjewadi',
    boundary: 'Not set',
    location: 'No location',
  },
];

function SetupSection({ id, title, description, actions, onChangeCapture, children }) {
  return (
    <section
      className="attendance-setup-section"
      id={id}
      aria-labelledby={`${id}-title`}
      onChangeCapture={onChangeCapture}
    >
      <header className="attendance-setup-section__header">
        <div>
          <h2 id={`${id}-title`}>{title}</h2>
          <p>{description}</p>
        </div>
        {actions ? <div className="attendance-setup-section__actions">{actions}</div> : null}
      </header>
      <div className="attendance-setup-section__body">{children}</div>
    </section>
  );
}

function SettingSwitch({ register, name, label, description }) {
  return (
    <div className="attendance-setup-setting">
      <div>
        <strong>{label}</strong>
        <p>{description}</p>
      </div>
      <ToggleSwitch {...register(name)} aria-label={label} />
    </div>
  );
}

function ExampleSelect({ control, name, label, value, helper, onReview }) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field }) => (
        <div className="attendance-setup-field">
          <Select
            {...field}
            label={label}
            options={[{ value, label: value }]}
            onChange={(selected) => {
              field.onChange(selected);
              onReview();
            }}
          />
          {helper ? <p>{helper}</p> : null}
        </div>
      )}
    />
  );
}

const deviceSchema = z.object({
  organization: z.string().min(1, 'Select an organization.'),
  entity: z.string().min(1, 'Select an entity.'),
  site: z.string().min(1, 'Select a site.'),
  name: z.string().trim().min(1, 'Enter a device name.'),
  model: z.string().min(1, 'Select a make and model.'),
  serial: z.string().trim().min(1, 'Enter a serial number.'),
  connection: z.string().min(1, 'Select a connection.'),
  deviceKey: z.string().trim().min(1, 'Enter a device key.'),
});

function AddDeviceForm({
  organizations,
  selectedOrganization,
  selectedEntity,
  onCancel,
  resetRef,
}) {
  const [testUnavailable, setTestUnavailable] = useState(false);
  const {
    control,
    register,
    handleSubmit,
    setValue,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(deviceSchema),
    defaultValues: {
      organization: selectedOrganization.name,
      entity: selectedEntity?.name ?? '',
      site: '',
      name: '',
      model: 'ZKTeco K40',
      serial: '',
      connection: 'Cloud push',
      deviceKey: '',
    },
  });
  const [organization, entity] = useWatch({ control, name: ['organization', 'entity'] });
  const selectedOrg = organizations.find((item) => item.name === organization);
  const sites =
    organization === 'Northwind Logistics'
      ? sampleSites.filter((site) => site.entity === entity)
      : [];

  useEffect(() => {
    resetRef.current = reset;
    return () => {
      resetRef.current = null;
    };
  }, [reset, resetRef]);

  return (
    <form
      className="attendance-device-form"
      aria-label="Add device"
      noValidate
      onChange={() => setTestUnavailable(false)}
      onSubmit={handleSubmit(() => setTestUnavailable(true))}
    >
      <div className="attendance-device-form__fields">
        <div className="attendance-device-form__row">
          <Controller
            name="organization"
            control={control}
            render={({ field }) => (
              <Select
                {...field}
                label="Organization"
                required
                options={organizations.map((item) => ({ value: item.name, label: item.name }))}
                error={errors.organization?.message}
                onChange={(value) => {
                  field.onChange(value);
                  setValue('entity', '');
                  setValue('site', '');
                }}
              />
            )}
          />
          <Controller
            name="entity"
            control={control}
            render={({ field }) => (
              <Select
                {...field}
                label="Entity"
                required
                placeholder="Select an entity"
                options={(selectedOrg?.entities ?? []).map((item) => ({
                  value: item.name,
                  label: item.name,
                }))}
                error={errors.entity?.message}
                onChange={(value) => {
                  field.onChange(value);
                  setValue('site', '');
                }}
              />
            )}
          />
        </div>
        <Controller
          name="site"
          control={control}
          render={({ field }) => (
            <Select
              {...field}
              label="Site"
              required
              placeholder="Select a site"
              disabled={!entity}
              options={sites.map((site) => ({ value: site.name, label: site.name }))}
              hint="Punches from this device count for this site."
              error={errors.site?.message}
            />
          )}
        />
        <div className="attendance-device-form__row">
          <TextInput
            {...register('name')}
            label="Device name"
            required
            error={errors.name?.message}
          />
          <Controller
            name="model"
            control={control}
            render={({ field }) => (
              <Select
                {...field}
                label="Make and model"
                required
                options={[{ value: 'ZKTeco K40', label: 'ZKTeco K40' }]}
                error={errors.model?.message}
              />
            )}
          />
        </div>
        <div className="attendance-device-form__row">
          <TextInput
            {...register('serial')}
            label="Serial number"
            required
            error={errors.serial?.message}
          />
          <Controller
            name="connection"
            control={control}
            render={({ field }) => (
              <Select
                {...field}
                label="Connection"
                required
                options={[{ value: 'Cloud push', label: 'Cloud push' }]}
                error={errors.connection?.message}
              />
            )}
          />
        </div>
        <TextInput
          {...register('deviceKey')}
          label="Device key"
          type="password"
          autoComplete="off"
          required
          hint="Shown in the device menu under Cloud server."
          error={errors.deviceKey?.message}
        />
        <div className="attendance-device-form__info">
          <Icon icon={circleInfo} aria-hidden="true" />
          <div>
            <strong>Test the connection before saving</strong>
            <p>Connection testing is not available in this preview.</p>
          </div>
        </div>
        {testUnavailable ? (
          <p className="attendance-device-form__notice" role="status">
            Connection testing is not available. No device was saved.
          </p>
        ) : null}
      </div>
      <footer className="attendance-device-form__actions">
        <Button variant="secondary" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit">Test connection</Button>
      </footer>
    </form>
  );
}

const punchMethodSchema = z.object({
  name: z.string().trim().min(1, 'Enter a method name.'),
  type: z.string().min(1, 'Select a method type.'),
  site: z.string(),
  verification: z.string(),
  window: z.string(),
  grace: z.string(),
  isDefault: z.boolean(),
  active: z.boolean(),
});

const sampleFormSelects = [
  {
    name: 'type',
    label: 'Method type',
    required: true,
    placeholder: 'Select type',
    hint: 'Choose how employees punch.',
    options: sampleMethods.map((method) => method.type),
  },
  {
    name: 'site',
    label: 'Applies to sites',
    hint: 'Select where this method applies.',
    options: ['All sites'],
  },
  {
    name: 'verification',
    label: 'Verification',
    placeholder: 'Select verification',
    hint: 'Select a verification option.',
    options: sampleMethods.map((method) => method.verification),
  },
  {
    name: 'window',
    label: 'Punch window',
    hint: 'Select a punch window.',
    options: ['On shift start', 'On shift start ± 30 min'],
  },
];

function PunchMethodForm({ onCancel, onPreviewSubmit, resetRef }) {
  const [saveUnavailable, setSaveUnavailable] = useState(false);
  const {
    control,
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(punchMethodSchema),
    defaultValues: {
      name: '',
      type: '',
      site: 'All sites',
      verification: '',
      window: 'On shift start',
      grace: '0',
      isDefault: false,
      active: true,
    },
  });

  useEffect(() => {
    resetRef.current = reset;
    return () => {
      resetRef.current = null;
    };
  }, [reset, resetRef]);

  return (
    <form
      className="attendance-punch-form"
      aria-label="Add punch method"
      noValidate
      onChange={() => setSaveUnavailable(false)}
      onSubmit={handleSubmit(() => {
        setSaveUnavailable(true);
        onPreviewSubmit();
      })}
    >
      <div className="attendance-punch-form__fields">
        <TextInput
          {...register('name')}
          label="Method name"
          hint="Enter a name to identify this method."
          required
          error={errors.name?.message}
        />
        {sampleFormSelects.map(({ name, label, options, required, placeholder, hint }) => (
          <Controller
            key={name}
            control={control}
            name={name}
            render={({ field }) => (
              <Select
                {...field}
                label={label}
                required={required}
                placeholder={placeholder}
                hint={hint}
                options={options.map((option) => ({ value: option, label: option }))}
                error={errors[name]?.message}
              />
            )}
          />
        ))}
        <TextInput
          {...register('grace')}
          label="Grace (min)"
          hint="Enter the grace period in minutes."
          type="number"
        />
        <div className="attendance-punch-form__toggles">
          <ToggleSwitch {...register('isDefault')} label="Set as default for all employees" />
          <ToggleSwitch {...register('active')} label="Active" />
        </div>
        {saveUnavailable ? (
          <p role="status">
            Saving punch methods is not available in this preview. No settings were saved.
          </p>
        ) : null}
      </div>
      <footer className="attendance-punch-form__actions">
        <Button size="small" variant="secondary" onClick={onCancel}>
          Cancel
        </Button>
        <Button size="small" type="submit">
          Save method
        </Button>
      </footer>
    </form>
  );
}

export function AttendancePunchProgress({ onBack, onNext, siteView, onSiteBack }) {
  return (
    <section className="attendance-punch-progress" aria-label="Attendance setup step">
      <span className="attendance-context-icon" aria-hidden="true">
        <Icon icon={fingerprint} />
      </span>
      <div className="attendance-punch-progress__title">
        <span>Step 1 of 5</span>
        <strong>Punch methods and devices</strong>
      </div>
      <div className="attendance-punch-progress__segments" aria-hidden="true">
        {[1, 2, 3, 4, 5].map((step) => (
          <span key={step} className={step === 1 ? 'is-current' : ''} />
        ))}
      </div>
      <div className="attendance-punch-progress__actions">
        {siteView ? (
          <Button
            size="small"
            variant="secondary"
            icon={<Icon icon={chevronLeft} />}
            onClick={onSiteBack}
          >
            Punch methods
          </Button>
        ) : (
          <>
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
              Shifts and rules
            </Button>
          </>
        )}
      </div>
    </section>
  );
}

export function AttendancePunchMethods({
  onBack,
  onNotice,
  organizations,
  selectedOrganization,
  selectedEntity,
  onAddSite,
  sitePreviewComplete,
}) {
  const [addingMethod, setAddingMethod] = useState(false);
  const [addingDevice, setAddingDevice] = useState(false);
  const [activeView, setActiveView] = useState('form');
  const [activeListTab, setActiveListTab] = useState('methods');
  const [methodFormVersion, setMethodFormVersion] = useState(0);
  const [deviceFormVersion, setDeviceFormVersion] = useState(0);
  const [reviewedByScope, setReviewedByScope] = useState({});
  const scopeKey = JSON.stringify([selectedOrganization.name, selectedEntity?.name ?? null]);
  const reviewed = reviewedByScope[scopeKey] ?? {};
  const review = (section) =>
    setReviewedByScope((previous) => ({
      ...previous,
      [scopeKey]: { ...previous[scopeKey], [section]: true },
    }));
  const reviewInputs = (section) => (event) => {
    if (event.target.matches('input:not([role="combobox"])')) review(section);
  };
  const methodResetRef = useRef(null);
  const deviceResetRef = useRef(null);
  const closeMethodDrawer = () => {
    methodResetRef.current?.();
    setAddingMethod(false);
  };
  const closeDeviceDrawer = () => {
    deviceResetRef.current?.();
    setAddingDevice(false);
  };
  const { control, register } = useForm({
    defaultValues: {
      recording: 'punch',
      biometric: true,
      web: true,
      mobile: true,
      qr: false,
      api: false,
      officeNetworks: true,
      ipRanges: '',
      face: false,
      offline: true,
      geoTagging: true,
      geoFencing: true,
      registeredPhone: true,
      outsideBoundary: 'Accept with a reason, send for approval',
      locationAccess: 'HR admin and the reporting manager',
      repeatPunch: '5 minutes',
      deviceOffline: 'Store on the device, sync later',
      outsideShift: 'Accept and flag for review',
      absenceBy: 'Reporting manager and HR',
      absenceLimit: '3 days after the date',
      confirmMonth: true,
      importFrequency: 'Every day',
      importBy: 'HR admin and HR executive',
      fileContents: 'In and out times',
      importError: 'Skip it and show it in the error list',
    },
  });
  const [
    recording,
    biometricEnabled,
    webEnabled,
    mobileEnabled,
    qrEnabled,
    apiEnabled,
    officeNetworks,
    outsideBoundary,
    locationAccess,
    repeatPunch,
    deviceOffline,
    outsideShift,
    absenceBy,
    absenceLimit,
    importFrequency,
    importBy,
    fileContents,
    importError,
  ] = useWatch({
    control,
    name: [
      'recording',
      'biometric',
      'web',
      'mobile',
      'qr',
      'api',
      'officeNetworks',
      'outsideBoundary',
      'locationAccess',
      'repeatPunch',
      'deviceOffline',
      'outsideShift',
      'absenceBy',
      'absenceLimit',
      'importFrequency',
      'importBy',
      'fileContents',
      'importError',
    ],
  });
  const nav =
    recording === 'punch'
      ? [
          ['recording', 'How attendance is recorded', Boolean(reviewed.recording && recording)],
          [
            'capture',
            'Capture methods',
            Boolean(
              reviewed.capture &&
              (biometricEnabled || webEnabled || mobileEnabled || qrEnabled || apiEnabled),
            ),
          ],
          ['methods', 'Punch methods', Boolean(reviewed.methods)],
          ['sites', 'Registered sites', sitePreviewComplete],
          [
            'location',
            'Location rules',
            Boolean(reviewed.location && outsideBoundary && locationAccess),
          ],
          [
            'security',
            'Security',
            Boolean(reviewed.security && repeatPunch && deviceOffline && outsideShift),
          ],
        ]
      : [
          ['recording', 'How attendance is recorded', Boolean(reviewed.recording && recording)],
          [
            'alternate',
            recording === 'exceptions' ? 'Absence marking' : 'Import settings',
            recording === 'exceptions'
              ? Boolean(reviewed.exceptions && absenceBy && absenceLimit)
              : Boolean(
                  reviewed.import && importFrequency && importBy && fileContents && importError,
                ),
          ],
        ];
  const unavailable = (action) =>
    onNotice(`${action} is not available in this preview. No settings were saved.`);
  const rowActions = (item, type) => (
    <div className="attendance-punch-row-actions">
      <Button
        variant="text"
        size="small"
        aria-label={`Edit ${item.name}`}
        onClick={() => unavailable(`Editing ${type}`)}
      >
        <Icon icon={pencil} className="action-icon--edit" aria-hidden="true" />
      </Button>
      <Button
        variant="text"
        size="small"
        className="attendance-punch-delete"
        aria-label={`Delete ${item.name}`}
        onClick={() => unavailable(`Deleting ${type}`)}
      >
        <Icon icon={trash2} className="action-icon--delete" aria-hidden="true" />
      </Button>
    </div>
  );
  const columns = [
    {
      key: 'name',
      header: 'Method',
      render: (method) => (
        <span>
          {method.name}
          <small className="attendance-setup-table-detail">{method.verification}</small>
        </span>
      ),
    },
    { key: 'type', header: 'Type', accessor: 'type' },
    { key: 'serial', header: 'Serial no.', accessor: 'serial' },
    { key: 'appliesTo', header: 'Applies to', accessor: 'appliesTo' },
    {
      key: 'status',
      header: 'Status',
      render: (method) => (
        <StatusChip
          className="attendance-punch-status"
          variant={method.status === 'Off' ? 'neutral' : 'success'}
        >
          {method.status}
        </StatusChip>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (method) => rowActions(method, 'punch methods'),
    },
  ];
  const listMethodColumns = [
    { key: 'name', header: 'Method', accessor: 'name' },
    { key: 'type', header: 'Type', accessor: 'type' },
    { key: 'appliesTo', header: 'Applies to', accessor: 'appliesTo' },
    { key: 'verification', header: 'Verification', accessor: 'verification' },
    {
      key: 'status',
      header: 'Status',
      render: (method) => (
        <StatusChip
          className="attendance-punch-status"
          variant={method.status === 'Off' ? 'neutral' : 'success'}
        >
          {method.status}
        </StatusChip>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (method) => rowActions(method, 'punch methods'),
    },
  ];
  const listSiteColumns = [
    {
      key: 'name',
      header: 'Site',
      render: (site) => (
        <span>
          <strong>{site.name}</strong>
          <small className="attendance-setup-table-detail">{site.detail}</small>
        </span>
      ),
    },
    { key: 'location', header: 'Location', accessor: 'location' },
    { key: 'radius', header: 'Radius', accessor: 'boundary' },
    { key: 'devices', header: 'Devices', render: () => '—' },
    { key: 'status', header: 'Status', render: () => '—' },
    {
      key: 'actions',
      header: 'Actions',
      render: (site) => rowActions(site, 'sites'),
    },
  ];

  return (
    <section className="attendance-punch-methods" aria-labelledby="attendance-punch-title">
      <header className="attendance-punch-heading">
        <div>
          <h1 id="attendance-punch-title">Punch methods and devices</h1>
          <p>Draft</p>
        </div>
        <div className="attendance-setup-section__actions">
          <div className="attendance-punch-view-toggle" role="group" aria-label="Punch method view">
            <Button
              size="small"
              variant="text"
              className="attendance-punch-view-toggle__button"
              aria-label="Form view"
              title="Form view"
              aria-pressed={activeView === 'form'}
              onClick={() => setActiveView('form')}
            >
              <Icon icon={layoutGrid} aria-hidden="true" />
            </Button>
            <Button
              size="small"
              variant="text"
              className="attendance-punch-view-toggle__button"
              aria-label="List view"
              title="List view"
              aria-pressed={activeView === 'list'}
              onClick={() => setActiveView('list')}
            >
              <Icon icon={listIcon} aria-hidden="true" />
            </Button>
          </div>
          {activeView === 'form' ? (
            <>
              <Button size="small" variant="secondary" onClick={onBack}>
                Cancel
              </Button>
              <Button
                size="small"
                variant="secondary"
                onClick={() => unavailable('Saving a draft')}
              >
                Save draft
              </Button>
            </>
          ) : null}
        </div>
      </header>
      {activeView === 'list' ? (
        <div className="attendance-punch-list-view">
          <div className="attendance-punch-list-view__toolbar">
            <div className="attendance-punch-tabs" role="tablist" aria-label="Punch setup lists">
              <button
                type="button"
                role="tab"
                id="attendance-punch-methods-tab"
                aria-controls="attendance-punch-methods-panel"
                aria-selected={activeListTab === 'methods'}
                className={activeListTab === 'methods' ? 'is-active' : ''}
                onClick={() => setActiveListTab('methods')}
              >
                Punch methods &amp; devices
              </button>
              <button
                type="button"
                role="tab"
                id="attendance-punch-sites-tab"
                aria-controls="attendance-punch-sites-panel"
                aria-selected={activeListTab === 'sites'}
                className={activeListTab === 'sites' ? 'is-active' : ''}
                onClick={() => setActiveListTab('sites')}
              >
                Sites
              </button>
            </div>
            {activeListTab === 'methods' ? (
              <div className="attendance-setup-section__actions">
                <Button
                  size="small"
                  variant="secondary"
                  onClick={() => {
                    onNotice('');
                    setMethodFormVersion((version) => version + 1);
                    setAddingMethod(true);
                  }}
                >
                  <span aria-hidden="true">+ </span>Add punch method
                </Button>
                <Button
                  size="small"
                  variant="secondary"
                  onClick={() => {
                    onNotice('');
                    setDeviceFormVersion((version) => version + 1);
                    setAddingDevice(true);
                  }}
                >
                  <span aria-hidden="true">+ </span>Add device
                </Button>
              </div>
            ) : (
              <Button size="small" variant="secondary" onClick={onAddSite}>
                <span aria-hidden="true">+ </span>Add site
              </Button>
            )}
          </div>
          <div
            id="attendance-punch-methods-panel"
            role="tabpanel"
            aria-labelledby="attendance-punch-methods-tab"
            hidden={activeListTab !== 'methods'}
          >
            <DataTable
              className="attendance-punch-table"
              caption="Punch methods and devices"
              columns={listMethodColumns}
              rows={sampleMethods}
              rowKey="name"
            />
          </div>
          <div
            id="attendance-punch-sites-panel"
            role="tabpanel"
            aria-labelledby="attendance-punch-sites-tab"
            hidden={activeListTab !== 'sites'}
          >
            <DataTable
              className="attendance-punch-table"
              caption="Registered sites"
              columns={listSiteColumns}
              rows={sampleSites}
              rowKey="name"
            />
          </div>
        </div>
      ) : null}
      <div className="attendance-setup-columns" hidden={activeView !== 'form'}>
        <StickySidebar
          as="nav"
          breakpoint={800}
          className="attendance-setup-nav"
          aria-label="Punch setup sections"
        >
          <span>Setup sections</span>
          {nav.map(([id, label, complete], index) => (
            <a
              key={id}
              className={index === 0 ? 'is-active' : ''}
              href={`#attendance-${id}`}
              aria-label={`${label} — ${complete ? 'Complete in preview' : 'Not complete'}`}
            >
              <span
                className={`attendance-setup-nav__marker${complete ? ' is-complete' : ''}`}
                aria-hidden="true"
              >
                {complete ? <Icon icon={check} /> : null}
              </span>
              {label}
            </a>
          ))}
        </StickySidebar>
        <div className="attendance-setup-sections">
          <SetupSection
            id="attendance-recording"
            title="How attendance is recorded"
            description="Pick one. You can change it later from a date you choose."
          >
            <div className="attendance-recording-options">
              {recordingOptions.map((option) => (
                <label
                  key={option.id}
                  className={`attendance-recording-option ${recording === option.id ? 'is-selected' : ''}`}
                >
                  <input
                    type="radio"
                    value={option.id}
                    {...register('recording')}
                    onClick={() => review('recording')}
                  />
                  <span className="attendance-setup-icon">
                    <Icon icon={option.icon} />
                  </span>
                  <span>
                    <strong>{option.title}</strong>{' '}
                    <span
                      className={`attendance-setup-badge ${option.id === 'punch' ? 'is-recommended' : ''}`}
                    >
                      {option.badge}
                    </span>
                    <small>{option.description}</small>
                  </span>
                </label>
              ))}
            </div>
            {recording === 'exceptions' ? (
              <div className="attendance-setup-info">
                <strong>What changes without punching</strong>
                <p>
                  Late marks, short hours, overtime and missing punch rules are hidden in steps 2
                  and 3. Sites and devices are not needed.
                </p>
              </div>
            ) : null}
          </SetupSection>
          {recording === 'punch' ? (
            <>
              <SetupSection
                id="attendance-capture"
                title="Capture methods"
                description="Turn on every method employees may use. A shift can allow fewer, never more."
                onChangeCapture={reviewInputs('capture')}
              >
                <div className="attendance-capture-list">
                  {captureMethods.map((method) => (
                    <div className="attendance-capture-card" key={method.id}>
                      <div className="attendance-capture-card__main">
                        <span className="attendance-setup-icon">
                          <Icon icon={method.icon} />
                        </span>
                        <div>
                          <strong>{method.name}</strong>
                          <p>{method.detail}</p>
                        </div>
                        <ToggleSwitch {...register(method.id)} aria-label={method.name} />
                      </div>
                      {method.id === 'web' && webEnabled ? (
                        <div className="attendance-capture-extra">
                          <label>
                            <input type="checkbox" {...register('officeNetworks')} /> Allow only
                            from office networks
                          </label>
                          {officeNetworks ? (
                            <TextInput
                              {...register('ipRanges')}
                              label="Allowed IP ranges"
                              placeholder="Enter IP ranges"
                            />
                          ) : null}
                        </div>
                      ) : null}
                      {method.id === 'mobile' && mobileEnabled ? (
                        <div className="attendance-capture-extra">
                          <label>
                            <input type="checkbox" {...register('face')} /> Ask for face
                            verification with each punch
                          </label>
                          <label>
                            <input type="checkbox" {...register('offline')} /> Allow offline punches
                            and sync them later
                          </label>
                        </div>
                      ) : null}
                    </div>
                  ))}
                </div>
              </SetupSection>
              <SetupSection
                id="attendance-methods"
                title="Registered punch methods & devices"
                description="How employees clock in. Each method maps to a device type."
                actions={
                  <>
                    <Button
                      size="small"
                      variant="secondary"
                      onClick={() => {
                        onNotice('');
                        setMethodFormVersion((version) => version + 1);
                        setAddingMethod(true);
                      }}
                    >
                      <span aria-hidden="true">+ </span>Add punch method
                    </Button>
                    <Button
                      size="small"
                      variant="secondary"
                      onClick={() => {
                        onNotice('');
                        setDeviceFormVersion((version) => version + 1);
                        setAddingDevice(true);
                      }}
                    >
                      <span aria-hidden="true">+ </span>Add device
                    </Button>
                  </>
                }
              >
                <DataTable
                  className="attendance-punch-table"
                  caption="Sample punch methods"
                  columns={columns}
                  rows={sampleMethods}
                  rowKey="name"
                />
              </SetupSection>
              <SetupSection
                id="attendance-sites"
                title="Registered sites"
                description="Places where employees punch. Geofencing and devices use these sites."
                actions={
                  <Button size="small" variant="secondary" onClick={onAddSite}>
                    <span aria-hidden="true">+ </span>Add site
                  </Button>
                }
              >
                <DataTable
                  caption="Sample registered sites"
                  rows={sampleSites}
                  rowKey="name"
                  columns={[
                    {
                      key: 'name',
                      header: 'Site',
                      render: (site) => (
                        <span>
                          <strong>{site.name}</strong>
                          <small className="attendance-setup-table-detail">{site.detail}</small>
                        </span>
                      ),
                    },
                    { key: 'entity', header: 'Entity', accessor: 'entity' },
                    { key: 'boundary', header: 'Boundary', accessor: 'boundary' },
                    { key: 'location', header: 'Location', accessor: 'location' },
                    {
                      key: 'actions',
                      header: 'Actions',
                      render: (site) => rowActions(site, 'sites'),
                    },
                  ]}
                />
              </SetupSection>
              <SetupSection
                id="attendance-location"
                title="Location rules"
                description="Recording a location and restricting a location are separate. Use either, both or neither."
                onChangeCapture={reviewInputs('location')}
              >
                <SettingSwitch
                  register={register}
                  name="geoTagging"
                  label="Geo-tagging"
                  description="Saves where each mobile or web punch happened. Nothing is blocked."
                />
                <SettingSwitch
                  register={register}
                  name="geoFencing"
                  label="Geofencing"
                  description="Checks that a mobile punch happened inside a site boundary."
                />
                <div className="attendance-setup-fields">
                  <ExampleSelect
                    control={control}
                    name="outsideBoundary"
                    label="If a punch is outside the boundary"
                    value="Accept with a reason, send for approval"
                    helper="The employee sees why. Punches are never rejected silently."
                    onReview={() => review('location')}
                  />
                  <ExampleSelect
                    control={control}
                    name="locationAccess"
                    label="Who can see locations"
                    value="HR admin and the reporting manager"
                    helper="Location is saved only at the time of a punch."
                    onReview={() => review('location')}
                  />
                </div>
              </SetupSection>
              <SetupSection
                id="attendance-security"
                title="Security"
                description="Protects punch data. Original punches are never edited or deleted."
                onChangeCapture={reviewInputs('security')}
              >
                <SettingSwitch
                  register={register}
                  name="registeredPhone"
                  label="One registered phone per employee"
                  description="HR can reset it when an employee changes phones."
                />
                <div className="attendance-setup-fields">
                  <ExampleSelect
                    control={control}
                    name="repeatPunch"
                    label="Ignore repeat punches within"
                    value="5 minutes"
                    helper="Stops double taps from creating extra punches."
                    onReview={() => review('security')}
                  />
                  <ExampleSelect
                    control={control}
                    name="deviceOffline"
                    label="If a device goes offline"
                    value="Store on the device, sync later"
                    helper="HR is alerted after 2 hours."
                    onReview={() => review('security')}
                  />
                  <div className="attendance-setup-field--full">
                    <ExampleSelect
                      control={control}
                      name="outsideShift"
                      label="If a punch is outside the shift schedule"
                      value="Accept and flag for review"
                      onReview={() => review('security')}
                    />
                  </div>
                </div>
              </SetupSection>
            </>
          ) : recording === 'exceptions' ? (
            <SetupSection
              id="attendance-alternate"
              title="Absence marking"
              description="Without punches, someone has to record who did not work."
              onChangeCapture={reviewInputs('exceptions')}
            >
              <div className="attendance-setup-fields">
                <ExampleSelect
                  control={control}
                  name="absenceBy"
                  label="Who can mark an employee absent"
                  value="Reporting manager and HR"
                  helper="Managers see only their own team."
                  onReview={() => review('exceptions')}
                />
                <ExampleSelect
                  control={control}
                  name="absenceLimit"
                  label="Mark absences up to"
                  value="3 days after the date"
                  helper="After that only HR can. Locked once the period closes."
                  onReview={() => review('exceptions')}
                />
              </div>
              <SettingSwitch
                register={register}
                name="confirmMonth"
                label="Ask employees to confirm their month"
                description="They see their month and can ask for a correction before the period closes."
              />
            </SetupSection>
          ) : (
            <SetupSection
              id="attendance-alternate"
              title="Import settings"
              description="Imported rows go through the same checks as punches before they count."
              onChangeCapture={reviewInputs('import')}
            >
              <div className="attendance-setup-fields">
                <ExampleSelect
                  control={control}
                  name="importFrequency"
                  label="How often"
                  value="Every day"
                  onReview={() => review('import')}
                />
                <ExampleSelect
                  control={control}
                  name="importBy"
                  label="Who can import"
                  value="HR admin and HR executive"
                  onReview={() => review('import')}
                />
                <ExampleSelect
                  control={control}
                  name="fileContents"
                  label="What the file has"
                  value="In and out times"
                  helper="Or only a day status such as present or absent."
                  onReview={() => review('import')}
                />
                <ExampleSelect
                  control={control}
                  name="importError"
                  label="If a row has an error"
                  value="Skip it and show it in the error list"
                  onReview={() => review('import')}
                />
              </div>
              <Button
                size="small"
                variant="secondary"
                onClick={() => unavailable('Downloading a template')}
              >
                Download template
              </Button>
            </SetupSection>
          )}
          <footer className="attendance-punch-footer">
            <Button size="small" variant="secondary" onClick={onBack}>
              Cancel
            </Button>
            <Button
              size="small"
              variant="secondary"
              onClick={() => unavailable('Saving and going to overview')}
            >
              Save and go to overview
            </Button>
            <Button
              size="small"
              onClick={() => {
                unavailable('Saving and continuing to shifts');
              }}
            >
              Save and continue to Shifts
            </Button>
          </footer>
        </div>
      </div>
      <Drawer
        open={addingMethod}
        title="Add punch method"
        description="Maps to a device type."
        backdropClassName="attendance-punch-drawer"
        onClose={closeMethodDrawer}
      >
        {addingMethod ? (
          <PunchMethodForm
            key={methodFormVersion}
            onCancel={closeMethodDrawer}
            onPreviewSubmit={() => review('methods')}
            resetRef={methodResetRef}
          />
        ) : null}
      </Drawer>
      <Drawer
        open={addingDevice}
        title="Add device"
        description="Connect a biometric or access device to a site."
        backdropClassName="attendance-device-drawer"
        onClose={closeDeviceDrawer}
      >
        {addingDevice ? (
          <AddDeviceForm
            key={deviceFormVersion}
            organizations={organizations}
            selectedOrganization={selectedOrganization}
            selectedEntity={selectedEntity}
            onCancel={closeDeviceDrawer}
            resetRef={deviceResetRef}
          />
        ) : null}
      </Drawer>
    </section>
  );
}
