import { useEffect, useId, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Icon } from '@iconify/react';
import building2 from '@iconify-icons/lucide/building-2';
import calendarDays from '@iconify-icons/lucide/calendar-days';
import check from '@iconify-icons/lucide/check';
import chevronDown from '@iconify-icons/lucide/chevron-down';
import chevronRight from '@iconify-icons/lucide/chevron-right';
import circleAlert from '@iconify-icons/lucide/circle-alert';
import clock from '@iconify-icons/lucide/clock';
import download from '@iconify-icons/lucide/download';
import fingerprint from '@iconify-icons/lucide/fingerprint';
import layers from '@iconify-icons/lucide/layers';
import mapPin from '@iconify-icons/lucide/map-pin';
import network from '@iconify-icons/lucide/network';
import settings from '@iconify-icons/lucide/settings';
import sparkles from '@iconify-icons/lucide/sparkles';
import upload from '@iconify-icons/lucide/upload';
import usersRound from '@iconify-icons/lucide/users-round';
import { ConfirmationDialog } from '@/shared/components/dialogs/ConfirmationDialog';
import { Checkbox } from '@/shared/components/forms/Checkbox';
import { Select } from '@/shared/components/forms/Select';
import { Button } from '@/shared/components/ui/Button';
import { Card } from '@/shared/components/ui/Card';
import { StatusChip } from '@/shared/components/ui/StatusChip';
import { Tabs } from '@/shared/components/ui/Tabs';
import { AttendanceSectionPreview } from '@/admin/feature/attendance/components/AttendanceSectionPreview';
import { AttendanceAddSite } from '@/admin/feature/attendance/components/AttendanceAddSite';
import {
  AttendancePunchMethods,
  AttendancePunchProgress,
} from '@/admin/feature/attendance/components/AttendancePunchMethods';
import { AttendanceExceptions } from '@/admin/feature/attendance/components/AttendanceExceptions';
import { AttendanceHolidayCalendars } from '@/admin/feature/attendance/components/AttendanceHolidayCalendars';
import { AttendanceShiftGroups } from '@/admin/feature/attendance/components/AttendanceShiftGroups';
import { AttendanceShiftRules } from '@/admin/feature/attendance/components/AttendanceShiftRules';
import { attendanceSectionPreviews } from '@/admin/feature/attendance/data/sectionPreviews';
import '../attendance.css';

const previewOrganizations = [
  {
    name: 'Northwind Logistics',
    detail: '3 entities · Attendance 2 of 5 steps done',
    entityCount: 3,
    entities: [
      { name: 'Pimpri-Chinchwad', detail: 'Uses organization rules', icon: network },
      { name: 'Kharadi', detail: 'Own rules in step 2', icon: network },
      { name: 'Hinjewadi', detail: 'Uses organization rules', icon: network },
    ],
  },
  {
    name: 'Northwind Freight',
    detail: '1 entity · Attendance not started',
    entityCount: 1,
    entities: [{ name: 'Sample entity', detail: 'Uses organization rules', icon: network }],
  },
  { name: 'Dyanesh Industries', detail: 'Organization setup 20% done', entities: [] },
];

const copySetupSchema = z.object({
  organization: z.literal('Northwind Logistics'),
  punchMethods: z.boolean(),
  shiftRules: z.boolean(),
  exceptions: z.boolean(),
  holidays: z.boolean(),
});

function CopySetupDialog({ onClose, onPreview }) {
  const formId = useId();
  const { control, register, handleSubmit } = useForm({
    resolver: zodResolver(copySetupSchema),
    defaultValues: {
      organization: 'Northwind Logistics',
      punchMethods: true,
      shiftRules: true,
      exceptions: false,
      holidays: false,
    },
  });
  const selectedCount = useWatch({
    control,
    name: ['punchMethods', 'shiftRules', 'exceptions', 'holidays'],
  }).filter(Boolean).length;

  return (
    <ConfirmationDialog
      open
      className="attendance-copy-dialog"
      title="Copy setup to Northwind Freight"
      description="Copied steps open as drafts, so you can review them before go-live."
      confirmText={`Copy ${selectedCount} ${selectedCount === 1 ? 'step' : 'steps'}`}
      confirmDisabled={selectedCount === 0}
      confirmForm={formId}
      onCancel={onClose}
    >
      <form id={formId} className="attendance-copy-form" onSubmit={handleSubmit(onPreview)}>
        <Controller
          name="organization"
          control={control}
          render={({ field }) => (
            <Select
              {...field}
              label="Copy from"
              required
              placeholder=""
              options={[{ value: 'Northwind Logistics', label: 'Northwind Logistics' }]}
              hint="Preview data only; organization permissions are not checked."
            />
          )}
        />
        <fieldset>
          <legend>What to copy</legend>
          <Checkbox
            {...register('punchMethods')}
            label="Punch methods (sites and devices are not copied)"
          />
          <Checkbox {...register('shiftRules')} label="Shifts and attendance rules (3 shifts)" />
          <Checkbox
            {...register('exceptions')}
            label="Exceptions and requests (draft, not finished)"
          />
          <Checkbox {...register('holidays')} label="Holiday calendar (not started)" />
        </fieldset>
        <p>Preview only: no settings will be copied.</p>
      </form>
    </ConfirmationDialog>
  );
}

function PreviewScopeSelect({ label, heading, value, options, onChange, onManage }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);
  const triggerRef = useRef(null);
  const menuId = useId();

  useEffect(() => {
    if (!open) return undefined;
    function closeOutside(event) {
      if (!rootRef.current?.contains(event.target)) setOpen(false);
    }
    document.addEventListener('pointerdown', closeOutside);
    return () => document.removeEventListener('pointerdown', closeOutside);
  }, [open]);

  function closeAndFocus() {
    setOpen(false);
    triggerRef.current?.focus();
  }

  return (
    <div
      className={`attendance-preview-select attendance-preview-select--${label.toLowerCase()}`}
      ref={rootRef}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && open) {
          event.preventDefault();
          event.stopPropagation();
          closeAndFocus();
        }
      }}
    >
      <button
        ref={triggerRef}
        type="button"
        className="attendance-context-field"
        aria-label={`${label}: ${value.name} (preview)`}
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={() => setOpen(!open)}
      >
        <strong>{value.name}</strong>
        <Icon icon={chevronDown} aria-hidden="true" />
      </button>
      {open ? (
        <div
          id={menuId}
          className="attendance-preview-menu"
          role="group"
          aria-label={`Switch ${label.toLowerCase()}`}
        >
          <p>
            {heading} <span>· Preview data</span>
          </p>
          {options.map((option) => {
            const selected = option.name === value.name;
            return (
              <button
                key={option.name}
                type="button"
                className={`attendance-preview-menu__option${selected ? ' is-selected' : ''}`}
                aria-pressed={selected}
                onClick={() => {
                  onChange(option);
                  closeAndFocus();
                }}
              >
                <Icon icon={option.icon || building2} aria-hidden="true" />
                <span>
                  <strong>{option.name}</strong>
                  <small>{option.detail}</small>
                </span>
                {selected ? <Icon icon={check} aria-hidden="true" /> : null}
              </button>
            );
          })}
          {onManage ? (
            <button
              type="button"
              className="attendance-preview-menu__manage"
              onClick={() => {
                setOpen(false);
                onManage();
              }}
            >
              <Icon icon={settings} aria-hidden="true" />
              Manage organizations
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

const attendanceSteps = [
  {
    id: 'punch-methods',
    number: 1,
    title: 'Punch methods and devices',
    description:
      'How employees punch, the sites they punch from and the devices that send punches.',
    detail: 'Required · about 10 min',
    status: 'Not started',
    action: 'Start',
    icon: fingerprint,
  },
  {
    id: 'shift-rules',
    number: 2,
    title: 'Shifts and attendance rules',
    description:
      'Shift timings, working days, breaks, grace, late marks, short hours and overtime.',
    detail: 'Required · uses the punch methods from step 1',
    status: 'Not started',
    action: 'Set up',
    icon: clock,
  },
  {
    id: 'exceptions',
    number: 3,
    title: 'Exceptions and requests',
    description:
      'Missing punches, regularization, work from home and outdoor duty, with one set of approvals.',
    detail: 'Required · about 5 min',
    status: 'Not started',
    action: 'Set up',
    icon: circleAlert,
  },
  {
    id: 'holidays',
    number: 4,
    title: 'Holidays and leave',
    description: 'Holidays and the leave types, per entity and site.',
    detail: 'Required · about 10 min',
    status: 'Not started',
    action: 'Set up',
    icon: calendarDays,
  },
  {
    id: 'employee-mapping',
    number: 5,
    title: 'Shift groups and employee mapping',
    description: 'Give each employee a shift, a holiday calendar and a work mode.',
    detail: 'Preview only · Each group needs a shift and a holiday calendar from steps 2 and 4',
    status: 'Preview',
    action: 'View preview',
    icon: usersRound,
  },
];

export default function AttendanceSetupPage() {
  const navigate = useNavigate();
  const [notice, setNotice] = useState('');
  const [activeTab, setActiveTab] = useState('configuration');
  const [configurationView, setConfigurationView] = useState('overview');
  const [selectedOrganization, setSelectedOrganization] = useState(previewOrganizations[0]);
  const [selectedEntity, setSelectedEntity] = useState(null);
  const [previewSites, setPreviewSites] = useState([]);
  const [copyDialogOpen, setCopyDialogOpen] = useState(false);
  const allEntities = {
    name: `All entities${selectedOrganization.entityCount ? ` (${selectedOrganization.entityCount})` : ''}`,
    detail: 'Organization rules',
    icon: layers,
  };
  const showAddSite = activeTab === 'configuration' && configurationView === 'add-site';
  const showPunchMethods =
    activeTab === 'configuration' &&
    (configurationView === 'punch-methods' || configurationView === 'add-site');
  const showShiftRules = activeTab === 'configuration' && configurationView === 'shift-rules';
  const showExceptions = activeTab === 'configuration' && configurationView === 'exceptions';
  const showHolidayCalendars = activeTab === 'configuration' && configurationView === 'holidays';
  const showShiftGroups = activeTab === 'configuration' && configurationView === 'shift-groups';
  const openPunchMethods = () => {
    setNotice('');
    setConfigurationView('punch-methods');
  };
  const openShiftRules = () => {
    setNotice('');
    setConfigurationView('shift-rules');
  };
  const openExceptions = () => {
    setNotice('');
    setConfigurationView('exceptions');
  };
  const openHolidayCalendars = () => {
    setNotice('');
    setConfigurationView('holidays');
  };
  const openShiftGroups = () => {
    setNotice('');
    setConfigurationView('shift-groups');
  };
  const continueToShiftGroups = () => {
    setNotice('Preview only: holiday settings were not saved.');
    setConfigurationView('shift-groups');
  };
  const continueToHolidays = () => {
    setNotice('Preview only: no exception settings were saved.');
    setConfigurationView('holidays');
  };
  const saveExceptionsToOverview = () => {
    setPreviewSites([]);
    setNotice('Preview only: no exception settings were saved.');
    setConfigurationView('overview');
  };
  const showOverview = () => {
    setNotice('');
    setPreviewSites([]);
    setConfigurationView('overview');
  };
  const showAddSitePage = () => {
    setNotice('');
    setConfigurationView('add-site');
  };
  const tabs = [
    { id: 'configuration', label: 'Configuration', status: 'in-progress' },
    { id: 'operations', label: 'Operations' },
    { id: 'processing', label: 'Processing' },
    { id: 'analytics', label: 'Analytics' },
  ];

  const contextBar = !showAddSite ? (
    <div className="attendance-context-bar" aria-label="Attendance scope">
      <span className="attendance-context-icon" aria-hidden="true">
        <Icon icon={building2} />
      </span>
      <div className="attendance-context-control">
        <span>Organization</span>
        <PreviewScopeSelect
          label="Organization"
          heading="Switch organization"
          value={selectedOrganization}
          options={previewOrganizations}
          onChange={(organization) => {
            if (organization !== selectedOrganization) setSelectedEntity(null);
            setSelectedOrganization(organization);
          }}
          onManage={() => navigate('/core-settings/first-login')}
        />
      </div>
      <div className="attendance-context-control">
        <span>Entity</span>
        <PreviewScopeSelect
          label="Entity"
          heading={selectedOrganization.name}
          value={selectedEntity ?? allEntities}
          options={[allEntities, ...selectedOrganization.entities]}
          onChange={(entity) => setSelectedEntity(entity === allEntities ? null : entity)}
        />
      </div>
      <p>
        {selectedEntity
          ? `${selectedEntity.name} · ${selectedEntity.detail}.`
          : showHolidayCalendars
            ? 'Each entity uses one calendar. A site can have a different one.'
            : selectedOrganization.entityCount
              ? `Rules apply to all ${selectedOrganization.entityCount} ${
                  selectedOrganization.entityCount === 1 ? 'entity' : 'entities'
                }, unless an entity has its own.`
              : 'Entity details are unavailable in this preview.'}
        {selectedOrganization !== previewOrganizations[0] ? (
          <span className="attendance-context-preview">
            Preview only: switching organizations does not change setup data.
          </span>
        ) : null}
        {selectedEntity ? (
          <span className="attendance-context-preview">
            Preview only: switching entities does not change setup data.
          </span>
        ) : null}
      </p>
    </div>
  ) : null;

  return (
    <section className="attendance-page attendance-page--setup">
      <Tabs
        className="attendance-tabs"
        tabs={tabs}
        value={activeTab}
        onChange={(tab) => {
          if (tab !== activeTab) setPreviewSites([]);
          setActiveTab(tab);
        }}
        label="Attendance sections"
      />

      <div className="attendance-content">
        {!showPunchMethods &&
        !showShiftRules &&
        !showExceptions &&
        !showHolidayCalendars &&
        !showShiftGroups ? (
          <header className="attendance-page-header">
            {activeTab === 'configuration' ? (
              <>
                <nav className="attendance-breadcrumb" aria-label="Breadcrumb">
                  <button type="button" onClick={() => navigate('/core-settings/setup')}>
                    Core settings
                  </button>
                  <span>/</span>
                  <button type="button" onClick={() => navigate('/core-settings/complete')}>
                    Setup complete
                  </button>
                  <span>/</span>
                  <span>Attendance setup</span>
                </nav>
                <h1>Set up attendance</h1>
                <p>
                  Five steps, done once. They decide how attendance is captured, checked and handed
                  over to payroll.
                </p>
              </>
            ) : (
              <>
                <h1>{attendanceSectionPreviews[activeTab].title}</h1>
                <p>{attendanceSectionPreviews[activeTab].description}</p>
              </>
            )}
          </header>
        ) : showPunchMethods ? (
          <AttendancePunchProgress
            onBack={showOverview}
            onNext={openShiftRules}
            siteView={showAddSite}
            onSiteBack={openPunchMethods}
          />
        ) : null}

        {!showShiftRules && !showExceptions && !showHolidayCalendars && !showShiftGroups
          ? contextBar
          : null}

        {showPunchMethods ? (
          <>
            <div hidden={showAddSite}>
              <AttendancePunchMethods
                onBack={showOverview}
                onNotice={setNotice}
                onAddSite={showAddSitePage}
                organizations={previewOrganizations}
                selectedOrganization={selectedOrganization}
                selectedEntity={selectedEntity}
                sitePreviewComplete={previewSites.some(
                  (site) =>
                    site.organization === selectedOrganization.name &&
                    (!selectedEntity || site.entity === selectedEntity.name),
                )}
              />
            </div>
            {showAddSite ? (
              <AttendanceAddSite
                organizations={previewOrganizations}
                selectedOrganization={selectedOrganization}
                selectedEntity={selectedEntity}
                onCancel={openPunchMethods}
                onPreviewSubmit={({ organization, entity }) =>
                  setPreviewSites((sites) => [...sites, { organization, entity }])
                }
              />
            ) : null}
          </>
        ) : showShiftRules ? (
          <AttendanceShiftRules
            contextBar={contextBar}
            organizationName={selectedOrganization.name}
            entityLabel={selectedEntity?.name ?? allEntities.name}
            selectedEntityName={selectedEntity?.name}
            onBack={showOverview}
            onNotice={setNotice}
            onNext={openExceptions}
          />
        ) : showExceptions ? (
          <AttendanceExceptions
            contextBar={contextBar}
            onBack={showOverview}
            onSaveOverview={saveExceptionsToOverview}
            onContinueToHolidays={continueToHolidays}
            onNotice={setNotice}
          />
        ) : showHolidayCalendars ? (
          <AttendanceHolidayCalendars
            contextBar={contextBar}
            organizationName={selectedOrganization.name}
            onBack={showOverview}
            onNext={continueToShiftGroups}
            onNotice={setNotice}
          />
        ) : showShiftGroups ? (
          <AttendanceShiftGroups
            contextBar={contextBar}
            onBack={showOverview}
            onNext={() =>
              setNotice('Go-live check is not implemented. No attendance settings were saved.')
            }
            onNotice={setNotice}
          />
        ) : activeTab === 'configuration' ? (
          <>
            <section className="attendance-progress-card" aria-label="Attendance setup progress">
              <div className="attendance-progress-ring" aria-label="0 of 5 steps done">
                <strong>0 of 5</strong>
                <span>steps done</span>
              </div>
              <div className="attendance-progress-copy">
                <h2>Attendance isn&apos;t set up yet</h2>
                <p>
                  Start with how employees punch in. Each step takes about 5 to 10 minutes, and you
                  can save a draft at any time.
                </p>
                <div className="attendance-progress-actions">
                  <Button
                    size="small"
                    icon={<Icon icon={chevronRight} />}
                    iconPosition="end"
                    onClick={openPunchMethods}
                  >
                    Start with punch methods
                  </Button>
                  {selectedOrganization === previewOrganizations[1] ? (
                    <Button
                      size="small"
                      variant="secondary"
                      onClick={() => setCopyDialogOpen(true)}
                    >
                      Copy from another organization
                    </Button>
                  ) : null}
                </div>
              </div>
              <aside className="attendance-readiness" aria-label="Before you go live">
                <h3>BEFORE YOU GO LIVE</h3>
                <dl>
                  <div>
                    <dt>Steps done</dt>
                    <dd>0 of 5</dd>
                  </div>
                  <div>
                    <dt>Sites with a map location</dt>
                    <dd>0</dd>
                  </div>
                  <div>
                    <dt>Devices connected</dt>
                    <dd>0</dd>
                  </div>
                  <div>
                    <dt>Employees mapped</dt>
                    <dd>0 of 248</dd>
                  </div>
                  <div>
                    <dt>Tracking start date</dt>
                    <dd>Not set</dd>
                  </div>
                </dl>
              </aside>
            </section>

            <div className="attendance-setup-layout">
              <Card
                className="attendance-steps-card"
                title="Setup steps"
                description="Follow the order shown. Later steps use what you set up earlier."
              >
                <div className="attendance-step-list">
                  {attendanceSteps.map((step) => (
                    <article className="attendance-step" key={step.id}>
                      <span
                        className={`attendance-step__icon attendance-step__icon--${step.id}`}
                        aria-hidden="true"
                      >
                        <Icon icon={step.icon} />
                      </span>
                      <div className="attendance-step__copy">
                        <div className="attendance-step__heading">
                          <span>STEP {step.number}</span>
                          <strong>{step.title}</strong>
                          <StatusChip variant="neutral" className="attendance-step__status">
                            {step.status}
                          </StatusChip>
                        </div>
                        <p>{step.description}</p>
                        <small>{step.detail}</small>
                      </div>
                      <Button
                        variant={step.number === 1 ? 'primary' : 'secondary'}
                        size="small"
                        disabled={step.status === 'Locked'}
                        onClick={() => {
                          if (step.id === 'punch-methods') openPunchMethods();
                          else if (step.id === 'shift-rules') openShiftRules();
                          else if (step.id === 'exceptions') openExceptions();
                          else if (step.id === 'holidays') openHolidayCalendars();
                          else if (step.id === 'employee-mapping') openShiftGroups();
                          else
                            setNotice(`${step.title} setup is ready for the next implementation.`);
                        }}
                      >
                        {step.action}
                      </Button>
                    </article>
                  ))}
                </div>
              </Card>

              <aside className="attendance-setup-aside">
                <Card
                  className="attendance-before-card"
                  title="Before you start"
                  description="Have these ready to finish faster"
                >
                  <div className="attendance-preparation-list">
                    <div>
                      <span className="attendance-preparation-list__icon">
                        <Icon icon={mapPin} aria-hidden="true" />
                      </span>
                      <p>
                        <strong>Site addresses</strong>
                        <small>Where employees work. You will pin each one on a map.</small>
                      </p>
                    </div>
                    <div>
                      <span className="attendance-preparation-list__icon">
                        <Icon icon={fingerprint} aria-hidden="true" />
                      </span>
                      <p>
                        <strong>Device list</strong>
                        <small>
                          Biometric device names, serial numbers and the site they are at.
                        </small>
                      </p>
                    </div>
                    <div>
                      <span className="attendance-preparation-list__icon">
                        <Icon icon={clock} aria-hidden="true" />
                      </span>
                      <p>
                        <strong>Shift timings</strong>
                        <small>Start, end, breaks and working days for each shift.</small>
                      </p>
                    </div>
                    <div>
                      <span className="attendance-preparation-list__icon">
                        <Icon icon={calendarDays} aria-hidden="true" />
                      </span>
                      <p>
                        <strong>Holiday list for 2027</strong>
                        <small>Holidays and the leave types, per entity and site.</small>
                      </p>
                    </div>
                  </div>
                </Card>

                <Card className="attendance-ai-card">
                  <span className="attendance-ai-card__tag">
                    <Icon icon={sparkles} aria-hidden="true" />
                    AI assist
                  </span>
                  <h2>Import shifts and holidays from a spreadsheet</h2>
                  <p>
                    Upload your current shift roster or holiday list. AI assist maps the columns and
                    shows a preview. Nothing is saved until you review it.
                  </p>
                  <div className="attendance-ai-card__actions">
                    <Button
                      size="small"
                      variant="secondary"
                      icon={<Icon icon={upload} />}
                      onClick={() =>
                        setNotice('Spreadsheet import is not connected in this preview.')
                      }
                    >
                      Upload Excel or CSV
                    </Button>
                    <Button
                      size="small"
                      variant="text"
                      icon={<Icon icon={download} />}
                      onClick={() =>
                        setNotice('The spreadsheet template is not available in this preview.')
                      }
                    >
                      Template
                    </Button>
                  </div>
                </Card>
              </aside>
            </div>
          </>
        ) : (
          <AttendanceSectionPreview
            section={attendanceSectionPreviews[activeTab]}
            onContinueSetup={() => setActiveTab('configuration')}
          />
        )}

        {notice && activeTab === 'configuration' ? (
          <p
            className={`attendance-inline-notice${showPunchMethods ? ' attendance-inline-notice--punch' : ''}`}
            role="status"
          >
            {notice}
          </p>
        ) : null}
      </div>
      {copyDialogOpen ? (
        <CopySetupDialog
          onClose={() => setCopyDialogOpen(false)}
          onPreview={() => {
            setCopyDialogOpen(false);
            setNotice('Copy setup is not connected in this preview. No settings were copied.');
          }}
        />
      ) : null}
    </section>
  );
}
