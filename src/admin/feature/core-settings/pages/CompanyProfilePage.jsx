import { Controller, useForm } from 'react-hook-form';
import { useLocation, useNavigate, useOutletContext } from 'react-router-dom';
import { zodResolver } from '@hookform/resolvers/zod';
import { Select } from '@/shared/components/forms/Select';
import { TextInput } from '@/shared/components/forms/TextInput';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Button } from '@/shared/components/ui/Button';
import { PageHeader } from '@/shared/components/ui/PageHeader';
import { SetupProgress } from '@/admin/feature/core-settings/components/SetupProgress';
import { industryOptions } from '@/admin/feature/core-settings/data/coreSettingsData';
import { useCreateOrganization } from '@/admin/feature/core-settings/hooks/useCreateOrganization';
import { companyProfileSchema } from '@/admin/validations/core-settings/schemas';

const profileSections = [
  'Organization details',
  'Contact and social',
  'Address',
  'Registration',
  'Branding',
];

export default function CompanyProfilePage() {
  const navigate = useNavigate();
  const { hash } = useLocation();
  const outletContext = useOutletContext();
  const { create, isPending, error } = useCreateOrganization();
  const activeSection = Math.max(
    0,
    profileSections.findIndex((_, index) => hash === `#profile-${index}`),
  );
  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(companyProfileSchema),
  });

  const cancel = () => navigate('/core-settings/setup');
  const submit = handleSubmit((values, event) => {
    if (isPending) return;
    const destination = event.nativeEvent.submitter?.value;
    const industry = industryOptions.find((option) => option.value === values.industry);
    const company = { ...values, industry: industry.label };
    if (destination === 'setup' || destination === 'entities') {
      create(company, () => {
        outletContext?.setShowSetupPreview?.(true);
        navigate(`/core-settings/${destination}`, { replace: true });
      });
    } else {
      create(company);
    }
  });

  return (
    <form className="core-page core-page--profile" onSubmit={submit} noValidate>
      <SetupProgress
        step={1}
        icon="▤"
        previous={{ label: 'Setup overview', to: '/core-settings/setup' }}
        next={{ label: 'Entities', to: '/core-settings/entities' }}
      />

      <div className="core-profile-heading">
        <span className="core-company-logo" aria-hidden="true">
          +
        </span>
        <PageHeader
          title="Organization profile"
          description="Create a new organization without a GSTIN."
          actions={
            <>
              <Button size="small" variant="secondary" onClick={cancel} disabled={isPending}>
                Cancel
              </Button>
              <Button size="small" type="submit" loading={isPending}>
                Create organization
              </Button>
            </>
          }
        />
      </div>
      <div className="core-profile-layout">
        <nav className="core-profile-tabs" aria-label="Organization profile sections">
          <p>Organization profile sections</p>
          {profileSections.map((section, index) => (
            <a
              href={`#profile-${index}`}
              key={section}
              className={activeSection === index ? 'is-active' : undefined}
              aria-current={activeSection === index ? 'location' : undefined}
            >
              <span aria-hidden="true">{index + 1}</span>
              {section}
            </a>
          ))}
        </nav>
        <div className="core-profile-content">
          {error ? (
            <AlertBanner
              variant="error"
              title="Could not create organization"
              description={error.message}
            />
          ) : null}
          <section className="core-panel core-profile-section" id="profile-0">
            <header className="core-panel__header">
              <div>
                <h2>Organization details</h2>
                <p>Who you are, as employees and authorities will see it.</p>
              </div>
            </header>
            <div className="core-form-grid">
              <TextInput
                {...register('organizationName')}
                label="Organization name"
                required
                hint="Enter the legal name as shown on the registration documents."
                error={errors.organizationName?.message}
              />
              <TextInput
                {...register('shortName')}
                label="Short name"
                required
                hint="2 to 50 characters. Used in employee codes."
                error={errors.shortName?.message}
              />
              <Controller
                name="industry"
                control={control}
                defaultValue=""
                render={({ field }) => (
                  <Select
                    {...field}
                    label="Industry type"
                    required
                    options={industryOptions}
                    placeholder="Select an industry"
                    error={errors.industry?.message}
                  />
                )}
              />
              <TextInput
                {...register('establishedDate')}
                label="Established date"
                type="date"
                hint="Date of incorporation."
              />
              <TextInput {...register('managerName')} label="Manager name" />
            </div>
          </section>

          <section className="core-panel core-profile-section" id="profile-1">
            <header className="core-panel__header">
              <div>
                <h2>Contact and social</h2>
                <p>How employees and candidates reach the organization.</p>
              </div>
            </header>
            <div className="core-form-grid">
              <TextInput {...register('phone')} label="Phone number" type="tel" placeholder="+91" />
              <TextInput
                {...register('email')}
                label="Email"
                type="email"
                placeholder="hr@example.com"
                error={errors.email?.message}
              />
              <TextInput
                {...register('website')}
                label="Website"
                type="url"
                placeholder="https://"
                error={errors.website?.message}
              />
            </div>
          </section>

          <section className="core-panel core-profile-section" id="profile-2">
            <header className="core-panel__header">
              <div>
                <h2>Address</h2>
                <p>Registered office address.</p>
              </div>
            </header>
            <div className="core-form-grid">
              <TextInput
                {...register('addressLine1')}
                label="Address line 1"
                required
                placeholder="Building, street"
                error={errors.addressLine1?.message}
              />
              <TextInput
                {...register('addressLine2')}
                label="Address line 2"
                placeholder="Area, landmark"
                error={errors.addressLine2?.message}
              />
              <TextInput
                {...register('postalCode')}
                label="PIN code"
                required
                inputMode="numeric"
                error={errors.postalCode?.message}
              />
              <TextInput {...register('city')} label="City" required error={errors.city?.message} />
              <TextInput
                {...register('state')}
                label="State"
                required
                error={errors.state?.message}
              />
              <TextInput
                {...register('country')}
                label="Country"
                required
                error={errors.country?.message}
              />
            </div>
          </section>

          <section className="core-panel core-profile-section" id="profile-3">
            <header className="core-panel__header">
              <div>
                <h2>Registration</h2>
                <p>Statutory numbers used in payroll and compliance filings.</p>
              </div>
            </header>
            <div className="core-form-grid">
              <TextInput
                {...register('pan')}
                label="PAN"
                error={errors.pan?.message}
                placeholder="10-character PAN"
                hint="Permanent Account Number."
              />
              <TextInput
                {...register('cin')}
                label="CIN"
                placeholder="Corporate identity number"
                hint="Companies and LLPs only."
              />
              <TextInput
                {...register('tan')}
                label="TAN"
                error={errors.tan?.message}
                placeholder="Tax deduction account number"
                hint="Needed for TDS returns."
              />
            </div>
          </section>

          <section className="core-panel core-profile-section" id="profile-4">
            <header className="core-panel__header">
              <div>
                <h2>Branding</h2>
                <p>Used on letters, payslips and employee documents.</p>
              </div>
            </header>
            <div className="core-branding-grid">
              {[
                ['logo', 'Logo'],
                ['stamp', 'Organization stamp'],
              ].map(([field, label]) => (
                <label className="core-upload-field" key={label}>
                  <span>{label}</span>
                  <input
                    {...register(field)}
                    type="file"
                    accept="image/png,image/jpeg"
                    aria-label={`Upload ${label}`}
                  />
                  <small>PNG or JPG</small>
                  {errors[field] ? (
                    <span className="field__error">{errors[field].message}</span>
                  ) : null}
                </label>
              ))}
            </div>
          </section>
          <div className="core-form-footer">
            <Button size="small" variant="secondary" onClick={cancel} disabled={isPending}>
              Cancel
            </Button>
            <Button
              size="small"
              variant="secondary"
              type="submit"
              value="setup"
              disabled={isPending}
            >
              Save and go to overview
            </Button>
            <Button size="small" type="submit" value="entities" disabled={isPending}>
              Save and continue to Entities ›
            </Button>
          </div>
        </div>
      </div>
    </form>
  );
}
