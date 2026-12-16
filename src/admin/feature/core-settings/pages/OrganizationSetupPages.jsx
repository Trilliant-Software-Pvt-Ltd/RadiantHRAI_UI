import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useLocation, useNavigate, useOutletContext } from 'react-router-dom';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button } from '@/shared/components/ui/Button';
import { AICopilotButton } from '@/shared/components/ui/AICopilotButton';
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

export function FirstLoginPage() {
  const navigate = useNavigate();
  const [notice, setNotice] = useState('');
  const user = useAuthStore((state) => state.user);

  return (
    <section className="core-page core-initial-setup">
      <section className="core-panel core-initial-setup__welcome">
        <div>
          <span className="core-pill core-pill--blue">
            {user?.name ? `Welcome, ${user.name}` : 'Welcome'}
          </span>
          <h1>Let&apos;s set up your organization</h1>
          <p>
            Add your company once and we use it for employee records, payroll, letters and
            compliance. This setup is a preview; no information is saved.
          </p>
          <div className="core-button-row">
            <Button onClick={() => navigate('/core-settings/organization/gstin')}>
              ＋ Add organization
            </Button>
            <Button
              variant="secondary"
              onClick={() => setNotice('Spreadsheet import is not connected in this preview.')}
            >
              Import from spreadsheet
            </Button>
          </div>
        </div>
        <aside className="core-initial-setup__handy">
          <h2>Keep these handy</h2>
          <div>
            <p>
              <strong>Company basics</strong>
              <span>Name, industry and date of incorporation.</span>
            </p>
            <p>
              <strong>GSTIN or PAN</strong>
              <span>Registry lookup is not connected in this preview.</span>
            </p>
            <p>
              <strong>Logo and stamp</strong>
              <span>PNG files can be added later.</span>
            </p>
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
            <span className="core-initial-setup__number">{step.number}</span>
            <div>
              <strong>
                {step.number}. {step.title}
              </strong>
              <small>Badge: {step.badge}</small>
            </div>
            <span className="core-pill core-pill--warning">+{step.points} pts</span>
            <small>After adding an organization</small>
          </div>
        ))}
      </section>
      {notice ? (
        <p className="core-inline-notice" role="status">
          {notice}
        </p>
      ) : null}
      <AICopilotButton
        className="core-overview-copilot"
        onClick={() => setNotice('AI Copilot is not available in this preview.')}
      />
    </section>
  );
}

export function SetupOverviewRoute() {
  const { showSetupPreview } = useOutletContext();
  const location = useLocation();

  return showSetupPreview || location.hash === '#cells' ? (
    <SetupOverviewPage />
  ) : (
    <FirstLoginPage />
  );
}

function OrganizationWizardHeader({ currentStep }) {
  const navigate = useNavigate();
  const steps = ['Find your company', 'Confirm details', 'Done'];

  return (
    <header className="core-wizard-header">
      <div>
        <strong>Add organization</strong>
        <span className="core-pill core-pill--blue">Earn your first badge: Identity set</span>
      </div>
      <button type="button" onClick={() => navigate('/core-settings/setup')}>
        × Exit setup
      </button>
      <div className="core-wizard-progress" aria-label={`Step ${currentStep} of 3`}>
        {steps.map((step, index) => (
          <span className={index + 1 <= currentStep ? 'is-current' : ''} key={step}>
            <i>{index + 1}</i>
            {step}
          </span>
        ))}
      </div>
    </header>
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
      <OrganizationWizardHeader currentStep={1} />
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
        <p className="core-wizard-footnote">Your progress is not saved in this preview.</p>
      </div>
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
      <OrganizationWizardHeader currentStep={2} />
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
    <section className="core-page core-wizard-page">
      <OrganizationWizardHeader currentStep={3} />
      <div className="core-wizard-card core-wizard-card--success">
        <span className="core-done-mark" aria-hidden="true">
          ✓
        </span>
        <h1>Organization setup preview is ready</h1>
        <p>This screen previews the next step. No organization was created or saved.</p>
        <div className="core-button-row">
          <Button variant="secondary" onClick={openSetupPreview}>
            Go to setup overview
          </Button>
          <Button onClick={openSetupPreview}>Complete company profile</Button>
        </div>
      </div>
    </section>
  );
}
