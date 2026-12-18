import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Navigate, useLocation, useNavigate, useOutletContext } from 'react-router-dom';
import { zodResolver } from '@hookform/resolvers/zod';
import { Icon } from '@iconify/react';
import briefcaseBusiness from '@iconify-icons/lucide/briefcase-business';
import building2 from '@iconify-icons/lucide/building-2';
import check from '@iconify-icons/lucide/check';
import chevronRight from '@iconify-icons/lucide/chevron-right';
import globe from '@iconify-icons/lucide/globe';
import layers from '@iconify-icons/lucide/layers';
import lockKeyhole from '@iconify-icons/lucide/lock-keyhole';
import network from '@iconify-icons/lucide/network';
import plus from '@iconify-icons/lucide/plus';
import upload from '@iconify-icons/lucide/upload';
import usersRound from '@iconify-icons/lucide/users-round';
import { Button } from '@/shared/components/ui/Button';
import { StatusChip } from '@/shared/components/ui/StatusChip';
import { Select } from '@/shared/components/forms/Select';
import { TextInput } from '@/shared/components/forms/TextInput';
import { setupSteps } from '@/admin/feature/core-settings/data/coreSettingsData';
import { useAuthStore } from '@/core/auth/authStore';
import SetupOverviewPage from '@/admin/feature/core-settings/pages/SetupOverviewPage';

import { gstinSchema, organizationSchema } from '@/admin/validations/core-settings/schemas';

const industryOptions = [
  { value: 'information-technology', label: 'Information Technology and Services' },
  { value: 'professional-services', label: 'Professional Services' },
  { value: 'manufacturing', label: 'Manufacturing' },
  { value: 'other', label: 'Other' },
];

const stepIcons = {
  'company-profile': building2,
  entities: network,
  departments: layers,
  cells: usersRound,
  designations: briefcaseBusiness,
  'countries-states': globe,
};

export function FirstLoginPage() {
  const navigate = useNavigate();
  const [notice, setNotice] = useState('');
  const user = useAuthStore((state) => state.user);

  return (
    <section className="core-page core-initial-setup">
      <section className="core-panel core-initial-setup__welcome">
        <div>
          <StatusChip variant="info">{user?.name ? `Welcome, ${user.name}` : 'Welcome'}</StatusChip>
          <h1>Let&apos;s set up your organization</h1>
          <p>
            Add your company once and we use it for employee records, payroll, letters and
            compliance. This setup is a preview; no information is saved.
          </p>
          <div className="core-button-row">
            <Button
              icon={<Icon icon={plus} />}
              onClick={() => navigate('/core-settings/organization/gstin')}
            >
              Add organization
            </Button>
            <Button
              variant="secondary"
              icon={<Icon icon={upload} />}
              onClick={() => setNotice('Spreadsheet import is not connected in this preview.')}
            >
              Import from spreadsheet
            </Button>
          </div>
        </div>
        <aside className="core-initial-setup__handy">
          <h2>Keep these handy</h2>
          <div>
            <div className="core-initial-setup__handy-item">
              <span className="core-initial-setup__handy-icon" aria-hidden="true">
                <Icon icon={building2} />
              </span>
              <p>
                <strong>Company basics</strong>
                <span>Name, industry and date of incorporation.</span>
              </p>
            </div>
            <div className="core-initial-setup__handy-item">
              <span className="core-initial-setup__handy-icon" aria-hidden="true">
                <Icon icon={briefcaseBusiness} />
              </span>
              <p>
                <strong>GSTIN or PAN</strong>
                <span>Registry lookup is not connected in this preview.</span>
              </p>
            </div>
            <div className="core-initial-setup__handy-item">
              <span className="core-initial-setup__handy-icon" aria-hidden="true">
                <Icon icon={upload} />
              </span>
              <p>
                <strong>Logo and stamp</strong>
                <span>PNG files can be added later.</span>
              </p>
            </div>
          </div>
        </aside>
      </section>
      <section className="core-panel core-initial-setup__steps">
        <header>
          <h2>What comes next</h2>
          <p>Six short steps after your organization is added.</p>
        </header>
        {setupSteps.map((step) => (
          <div className="core-initial-setup__step" key={step.id}>
            <span
              className={`core-initial-setup__number core-initial-setup__number--${step.id}`}
              aria-hidden="true"
            >
              <Icon icon={stepIcons[step.id]} />
            </span>
            <div>
              <strong>
                {step.number}. {step.title}
              </strong>
              <small>Badge: {step.badge}</small>
            </div>
            <StatusChip variant="points">+{step.points} pts</StatusChip>
            <small className="core-initial-setup__locked">
              <Icon icon={lockKeyhole} aria-hidden="true" />
              Unlocks after you add an organization
            </small>
          </div>
        ))}
      </section>
      {notice ? (
        <p className="core-inline-notice" role="status">
          {notice}
        </p>
      ) : null}
    </section>
  );
}

export function SetupOverviewRoute() {
  const { showSetupPreview } = useOutletContext();
  const location = useLocation();

  if (location.hash === '#cells') {
    return <Navigate to="/core-settings/entities" replace />;
  }

  return showSetupPreview ? <SetupOverviewPage /> : <FirstLoginPage />;
}

function OrganizationWizardProgress({ currentStep }) {
  const steps = ['Find your company', 'Confirm details', 'Done'];

  return (
    <nav className="core-wizard-progress" aria-label={`Step ${currentStep} of 3`}>
      {steps.map((step, index) => (
        <span
          className={
            index + 1 < currentStep ? 'is-complete' : index + 1 === currentStep ? 'is-current' : ''
          }
          aria-current={index + 1 === currentStep ? 'step' : undefined}
          key={step}
        >
          <i>{index + 1}</i>
          {step}
        </span>
      ))}
    </nav>
  );
}

export function GstinStepPage() {
  const navigate = useNavigate();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({ resolver: zodResolver(gstinSchema), defaultValues: { gstin: '' } });

  const continuePreview = handleSubmit(() => navigate('/core-settings/organization/confirm'));

  return (
    <section className="core-page core-wizard-page">
      <OrganizationWizardProgress currentStep={1} />
      <div className="core-wizard-card">
        <h1>Start with your GSTIN</h1>
        <p>
          In the connected product, a GSTIN lookup can prefill legal details. This preview does not
          contact a registry.
        </p>
        <form
          className="core-form-grid core-form-grid--single"
          onSubmit={continuePreview}
          noValidate
        >
          <TextInput
            {...register('gstin')}
            label="GST number (GSTIN)"
            required
            placeholder="15 characters, e.g. 27ABCDE1234F1Z5"
            hint="Found on your GST registration certificate."
            error={errors.gstin?.message}
          />
          <div className="core-button-row">
            <Button type="submit">Continue</Button>
            <button
              className="core-text-button"
              type="button"
              onClick={() => navigate('/core-settings/organization/confirm')}
            >
              No GSTIN? Enter details manually
            </button>
          </div>
        </form>
      </div>
      <p className="core-wizard-footnote">Your progress is not saved in this preview.</p>
    </section>
  );
}

export function ConfirmOrganizationPage() {
  const navigate = useNavigate();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(organizationSchema),
    defaultValues: {
      organizationName: '',
      shortName: '',
      industry: '',
      establishedDate: '',
    },
  });

  const showPreviewNotice = handleSubmit(() => navigate('/core-settings/organization/done'));

  return (
    <section className="core-page core-wizard-page">
      <OrganizationWizardProgress currentStep={2} />
      <div className="core-wizard-card core-wizard-card--wide">
        <h1>Confirm your details</h1>
        <p>
          Preview only: no registry data is loaded, and the organization will not be created or
          saved.
        </p>
        <div className="core-gst-summary">
          <div>
            <span>Legal name</span>
            <strong>Not verified</strong>
          </div>
          <div>
            <span>PAN</span>
            <strong>Not provided</strong>
          </div>
          <div>
            <span>Registered address</span>
            <strong>Add your registered address</strong>
          </div>
          <div>
            <span>State and country</span>
            <strong>Select during setup</strong>
          </div>
        </div>
        <form className="core-form-grid" onSubmit={showPreviewNotice} noValidate>
          <TextInput
            {...register('organizationName')}
            label="Organization name"
            required
            hint="The name employees see. Can be shorter than the legal name."
            error={errors.organizationName?.message}
          />
          <TextInput
            {...register('shortName')}
            label="Short name"
            required
            hint="2 to 10 characters. Used in employee codes."
            error={errors.shortName?.message}
          />
          <Select
            {...register('industry')}
            label="Industry type"
            required
            options={industryOptions}
            placeholder="Select an industry"
            error={errors.industry?.message}
          />
          <TextInput
            {...register('establishedDate')}
            label="Established date"
            type="date"
            hint="Optional. Date of incorporation."
          />
          <div className="core-button-row core-form-actions">
            <Button
              variant="secondary"
              onClick={() => navigate('/core-settings/organization/gstin')}
            >
              Back
            </Button>
            <Button type="submit">Create organization</Button>
          </div>
        </form>
        <p className="core-wizard-footnote">No data is submitted or saved.</p>
      </div>
    </section>
  );
}

export function OrganizationDonePage() {
  const navigate = useNavigate();
  const { setShowSetupPreview } = useOutletContext();

  const openSetupPreview = () => {
    setShowSetupPreview(true);
    navigate('/core-settings/setup');
  };

  return (
    <section className="core-page core-wizard-page core-wizard-page--complete">
      <OrganizationWizardProgress currentStep={3} />
      <div className="core-wizard-card core-wizard-card--success">
        <span className="core-done-mark" aria-hidden="true">
          <Icon icon={check} />
        </span>
        <h1>Organization setup preview is ready</h1>
        <p>This screen previews the next step. No organization was created or saved.</p>
        <div className="core-button-row">
          <Button variant="secondary" onClick={openSetupPreview}>
            Go to setup overview
          </Button>
          <Button icon={<Icon icon={chevronRight} />} iconPosition="end" onClick={openSetupPreview}>
            Complete company profile
          </Button>
        </div>
      </div>
      <p className="core-wizard-footnote">Your progress is not saved in this preview.</p>
    </section>
  );
}
