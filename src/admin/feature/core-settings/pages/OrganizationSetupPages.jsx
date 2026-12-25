import { useEffect, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Navigate, useLocation, useNavigate, useOutletContext } from 'react-router-dom';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import { Icon } from '@iconify/react';
import briefcaseBusiness from '@iconify-icons/lucide/briefcase-business';
import building2 from '@iconify-icons/lucide/building-2';
import check from '@iconify-icons/lucide/check';
import chevronRight from '@iconify-icons/lucide/chevron-right';
import circleAlert from '@iconify-icons/lucide/circle-alert';
import circleCheck from '@iconify-icons/lucide/circle-check';
import loaderCircle from '@iconify-icons/lucide/loader-circle';
import triangleAlert from '@iconify-icons/lucide/triangle-alert';
import x from '@iconify-icons/lucide/x';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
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
import { industryOptions, setupSteps } from '@/admin/feature/core-settings/data/coreSettingsData';
import { useCreateOrganization } from '@/admin/feature/core-settings/hooks/useCreateOrganization';
import {
  useGstinCompany,
  useGstinLookup,
} from '@/admin/feature/core-settings/hooks/useGstinLookup';
import { useAuthStore } from '@/core/auth/authStore';
import { tenantQueryKey } from '@/core/tenant/queryKeys';
import SetupOverviewPage from '@/admin/feature/core-settings/pages/SetupOverviewPage';

import { gstinSchema, organizationSchema } from '@/admin/validations/core-settings/schemas';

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
            Add your organization once and RadiantHR uses it for employee records, payroll, letters
            and compliance. It takes about 10 minutes, and you can save and come back at any
            time.{' '}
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
                <strong>Organization basics</strong>
                <span>Name, industry and date of incorporation.</span>
              </p>
            </div>
            <div className="core-initial-setup__handy-item">
              <span className="core-initial-setup__handy-icon" aria-hidden="true">
                <Icon icon={briefcaseBusiness} />
              </span>
              <p>
                <strong>GSTIN or PAN</strong>
                <span>We use it to fill your legal name and address.</span>
              </p>
            </div>
            <div className="core-initial-setup__handy-item">
              <span className="core-initial-setup__handy-icon" aria-hidden="true">
                <Icon icon={upload} />
              </span>
              <p>
                <strong>Logo and stamp</strong>
                <span>PNG files. You can add them later.</span>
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
  const {
    showSetupPreview,
    selectedOrganization,
    organizationLoading,
    organizationError,
    refreshOrganizations,
  } = useOutletContext();
  const location = useLocation();

  if (location.hash === '#cells') {
    return <Navigate to="/core-settings/entities" replace />;
  }

  if (!showSetupPreview && organizationLoading) {
    return <p role="status">Loading organizations...</p>;
  }
  if (!showSetupPreview && organizationError) {
    return (
      <section className="core-page">
        <p className="core-inline-notice" role="alert">
          Unable to load organizations: {organizationError}
        </p>
        <Button variant="secondary" onClick={refreshOrganizations}>
          Try again
        </Button>
      </section>
    );
  }

  return showSetupPreview ? (
    <SetupOverviewPage
      organizationName={selectedOrganization?.name}
      organizationEncryptedId={selectedOrganization?.encryptedId ?? null}
    />
  ) : (
    <FirstLoginPage />
  );
}

function OrganizationWizardProgress({ currentStep }) {
  const steps = ['Find your organization', 'Confirm details', 'Done'];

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
  useEffect(() => {
    window.sessionStorage.removeItem('organizationManualEntry');
  }, []);
  const [gstin, setGstin] = useState('');
  const [dismissed, setDismissed] = useState(false);
  const parsed = gstinSchema.safeParse({ gstin });
  const { company, confirm, isFetching, error, refetch } = useGstinLookup(parsed.data?.gstin);
  const notFound = error?.code === 'GSTIN_NOT_FOUND' || error?.status === 404;
  const unavailable =
    error && !notFound && (!error.status || error.status === 408 || error.status >= 500);
  const fieldError = notFound
    ? "We couldn't find this GSTIN in the GST registry. Check the number, or enter your details manually."
    : !unavailable && (error?.message || (gstin && parsed.error?.issues[0].message));
  const retry = unavailable && (
    <button
      type="button"
      className="core-text-button"
      onClick={() => {
        setDismissed(false);
        refetch();
      }}
    >
      Try again
    </button>
  );

  return (
    <section className="core-page core-wizard-page">
      <OrganizationWizardProgress currentStep={1} />
      <div className="core-wizard-card core-gstin">
        <h1>Start with your GSTIN</h1>
        <p>
          We look it up in the GST registry and fill your legal name, registered address, state and
          PAN. You can change anything on the next screen.
        </p>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            confirm();
          }}
          noValidate
        >
          <TextInput
            name="gstin"
            value={gstin}
            onChange={(event) => {
              setGstin(event.target.value.trim().toUpperCase());
              setDismissed(false);
            }}
            label="GST number (GSTIN)"
            required
            placeholder="27AABCT1234F1Z5"
            hint={
              !fieldError && !isFetching && !unavailable
                ? '15 characters, e.g. 27ABCDE1234F1Z5. Found on your GST registration certificate.'
                : undefined
            }
            error={
              fieldError && (
                <span role="alert">
                  <Icon icon={circleAlert} width={14} aria-hidden="true" />
                  {fieldError}
                </span>
              )
            }
          />
          {isFetching && (
            <div className="core-gstin__loading" role="status">
              <Icon icon={loaderCircle} width={16} aria-hidden="true" />
              Looking up the GST registry&hellip;
            </div>
          )}
          {!dismissed && (company || unavailable) && (
            <AlertBanner
              variant={company ? 'success' : 'warning'}
              icon={<Icon icon={company ? circleCheck : triangleAlert} width={18} />}
              title={
                company
                  ? `Found: ${[company.organizationName, company.city, company.state].filter(Boolean).join(', ')}`
                  : "The GST registry isn't responding"
              }
              description={
                unavailable &&
                "Try again in a minute, or enter your details manually. We'll keep the GSTIN you typed."
              }
              action={
                <>
                  {retry}
                  <button
                    type="button"
                    className="core-text-button"
                    aria-label="Dismiss GST notice"
                    onClick={() => setDismissed(true)}
                  >
                    <Icon icon={x} width={16} />
                  </button>
                </>
              }
            />
          )}
          {dismissed && retry}
          <div className="core-button-row">
            <Button
              type="submit"
              disabled={!company}
              icon={<Icon icon={chevronRight} width={16} />}
              iconPosition="end"
            >
              Continue
            </Button>
            <Button
              variant="text"
              onClick={() => {
                window.sessionStorage.setItem('organizationManualEntry', 'true');
                navigate('/core-settings/company-profile', {
                  state: { manualEntry: true, gstNumber: unavailable ? gstin : '' },
                });
              }}
            >
              No GSTIN? Enter details manually
            </Button>
          </div>
        </form>
      </div>
      <p className="core-wizard-footnote">Your progress is saved after each step.</p>
    </section>
  );
}

export function ConfirmOrganizationPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const company = useGstinCompany();
  const { state } = useLocation();
  const { create, isPending, error } = useCreateOrganization();
  const address = [
    company?.addressLine1,
    company?.addressLine2,
    company?.addressLine3,
    company?.city,
    company?.postalCode,
  ]
    .filter(Boolean)
    .join(', ');
  const region = [company?.state, company?.country].filter(Boolean).join(', ');
  const industry = company?.industry || '';
  const match = industryOptions.find(
    ({ value, label }) => value === industry || label.toLowerCase() === industry.toLowerCase(),
  );
  const options =
    industry && !match
      ? [...industryOptions, { value: industry, label: industry }]
      : industryOptions;
  const summary = [
    ['Legal name', company?.organizationName || 'Not verified'],
    ['PAN', company?.pan || 'Not provided'],
    ['Registered address', address || 'Not provided'],
    ['State and country', region || 'Not provided'],
  ];
  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(organizationSchema),
    defaultValues: {
      organizationName: company?.organizationName || '',
      shortName: company?.shortName || '',
      industry: match?.value || industry,
      establishedDate: company?.establishedDate || '',
    },
  });

  const lookupExpired = state?.lookupKey && !company;
  const submit = handleSubmit((values) => {
    if (lookupExpired || isPending) return;
    const selected = options.find((option) => option.value === values.industry);
    const confirmedCompany = {
      ...company,
      ...values,
      industry: values.industry === match?.value ? industry : selected.label,
      legalName: company.organizationName,
    };
    create(confirmedCompany, () => {
      queryClient.setQueryDefaults(tenantQueryKey('created-gst-profile'), { gcTime: Infinity });
      queryClient.setQueryData(tenantQueryKey('created-gst-profile'), confirmedCompany);
      window.sessionStorage.setItem('organizationGstCreated', 'true');
      navigate('/core-settings/organization/done', {
        replace: true,
        state: { created: true },
      });
    });
  });

  return (
    <section className="core-page core-wizard-page">
      <OrganizationWizardProgress currentStep={2} />
      <div className="core-wizard-card" style={{ width: '649px', maxWidth: '100%' }}>
        <h1>Confirm your details</h1>
        <p>Check what we found and fill the three fields we could not.</p>
        <div className="core-gst-summary">
          {summary.map(([label, value]) =>
            value ? (
              <div key={label}>
                <span>{label} · From GST</span>
                <strong>{value}</strong>
              </div>
            ) : null,
          )}
        </div>
        <form className="core-form-grid" onSubmit={submit} noValidate>
          <TextInput
            {...register('organizationName')}
            readOnly={isPending}
            label="Organization name"
            required
            hint="The name employees see. Can be shorter than the legal name."
            hintStyle={{ fontSize: '10px' }}
            error={errors.organizationName?.message}
          />
          <TextInput
            {...register('shortName')}
            readOnly={isPending}
            label="Short name"
            required
            hint="2 to 50 characters. Used in employee codes."
            hintStyle={{ fontSize: '10px' }}
            error={errors.shortName?.message}
          />
          <Controller
            name="industry"
            control={control}
            render={({ field }) => (
              <Select
                {...field}
                disabled={isPending}
                label="Industry type"
                required
                options={options}
                placeholder="Select an industry"
                error={errors.industry?.message}
              />
            )}
          />
          <TextInput
            {...register('establishedDate')}
            readOnly={isPending}
            label="Established date"
            type="date"
            hint={
              company?.establishedDate
                ? 'GST registration date. Check your incorporation date.'
                : 'Optional. Date of incorporation.'
            }
            hintStyle={{ fontSize: '10px' }}
          />
          {lookupExpired || error ? (
            <p className="core-inline-notice core-form-actions" role="alert">
              {lookupExpired
                ? 'GST details expired. Go back and look up your GSTIN again.'
                : error.message}
            </p>
          ) : null}
          <div className="core-button-row core-form-actions">
            <Button
              variant="secondary"
              disabled={isPending}
              onClick={() => navigate('/core-settings/organization/gstin')}
            >
              Back
            </Button>
            <Button type="submit" loading={isPending} disabled={Boolean(lookupExpired)}>
              Create organization
            </Button>
          </div>
        </form>
      </div>
    </section>
  );
}

export function OrganizationDonePage() {
  const navigate = useNavigate();
  const { state } = useLocation();
  const { setShowSetupPreview } = useOutletContext();

  const openSetupPreview = () => {
    setShowSetupPreview(true);
    navigate('/core-settings/setup');
  };

  return (
    <section className="core-page core-wizard-page core-wizard-page--complete">
      <OrganizationWizardProgress currentStep={3} />
      <div className="core-wizard-card core-wizard-card--success">
        {state?.created ? (
          <span className="core-done-mark" aria-hidden="true">
            <Icon icon={check} />
          </span>
        ) : null}
        <h1>{state?.created ? 'Organization created successfully' : 'Organization setup'}</h1>
        <div className="core-button-row">
          <Button variant="secondary" onClick={openSetupPreview}>
            Go to setup overview
          </Button>
          <Button icon={<Icon icon={chevronRight} />} iconPosition="end" onClick={openSetupPreview}>
            Complete organization profile
          </Button>
        </div>
      </div>
    </section>
  );
}
