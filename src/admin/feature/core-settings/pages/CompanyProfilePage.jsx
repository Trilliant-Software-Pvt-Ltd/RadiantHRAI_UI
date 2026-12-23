import { Controller, useForm } from 'react-hook-form';
import { useLocation, useNavigate, useOutletContext } from 'react-router-dom';
import { zodResolver } from '@hookform/resolvers/zod';
import { Select } from '@/shared/components/forms/Select';
import { TextInput } from '@/shared/components/forms/TextInput';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Button } from '@/shared/components/ui/Button';
import { PageHeader } from '@/shared/components/ui/PageHeader';
import { useToast } from '@/shared/components/feedback/ToastContext';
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
  const { showToast } = useToast();
  const navigate = useNavigate();
  const { hash, state } = useLocation();
  const isManualEntry =
    state?.manualEntry === true ||
    window.sessionStorage.getItem('organizationManualEntry') === 'true';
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
    defaultValues: isManualEntry
      ? {
          organizationName: '',
          shortName: '',
          legalName: '',
          managerName: '',
          industry: '',
          establishedDate: '',
          phone: '',
          email: '',
          website: '',
          addressLine1: '',
          addressLine2: '',
          postalCode: '',
          city: '',
          state: '',
          country: '',
          gstNumber: state?.gstNumber ?? '',
          pan: '',
          cin: '',
          tan: '',
        }
      : {
          organizationName: 'Northwind Logistics',
          shortName: 'NWL',
          legalName: 'Northwind Logistics Private Limited',
          managerName: 'Abhishek Digital',
          industry: 'information-technology',
          establishedDate: '2016-01-31',
          phone: '+91 9876543122',
          email: 'hr@northwindlogistics.in',
          website: 'https://northwindlogistics.in',
          addressLine1: 'Office 402, Pentagon Tower, Mumbai-Pune Highway',
          addressLine2: 'Near Akurdi Railway Station',
          postalCode: '411019',
          city: 'Pimpri-Chinchwad',
          state: 'Maharashtra',
          country: 'India',
          gstNumber: '27ABCDE1234F1Z6',
          pan: 'AABCT1234F',
          cin: 'U72900PN2016PTC098765',
          tan: 'PNET12345C',
        },
  });

  const cancel = () => navigate('/core-settings/setup');
  const submit = handleSubmit((values, event) => {
    if (isPending) return;
    const destination = event.nativeEvent.submitter?.value;
    const industry = industryOptions.find((option) => option.value === values.industry);
    const company = { ...values, industry: industry.label };
    if (destination === 'setup' || destination === 'entities') {
      create(company, () => {
        showToast({ type: 'success', title: 'Organization created' });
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
          NW
        </span>
        <PageHeader
          title="Organization profile"
          description="Northwind Logistics · Last saved 8 Dec 2026, 13:40 PM by Abhishek Digital"
          actions={
            <>
              <Button size="small" variant="secondary" onClick={cancel} disabled={isPending}>
                Cancel
              </Button>
              <Button size="small" type="submit" loading={isPending}>
                Save changes
              </Button>
            </>
          }
        />
      </div>
      <div className="core-profile-layout">
        <nav className="core-profile-tabs" aria-label="Organization profile sections">
          <p>
            Organization profile
            <br />
            sections
          </p>
          {profileSections.map((section, index) => (
            <a
              href={`#profile-${index}`}
              key={section}
              className={activeSection === index ? 'is-active' : undefined}
              aria-current={activeSection === index ? 'location' : undefined}
            >
              <span aria-hidden="true" className={index < 4 ? 'is-complete' : undefined}>
                {index < 4 ? '✓' : index + 1}
              </span>
              {section}
            </a>
          ))}
        </nav>
        <div className="core-profile-content">
          {isManualEntry ? null : (
            <div className="core-profile-notice" role="status">
              <span className="core-profile-notice__icon" aria-hidden="true">
                ◆
              </span>
              <div>
                <strong>Filled 6 fields from your GSTIN</strong>
                <span>
                  Legal name, address, state and PAN were from the GST registry. Fields marked from
                  GST can still be edited.
                </span>
              </div>
              <button type="button" aria-label="Dismiss GSTIN field notice">
                Undo
              </button>
            </div>
          )}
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
                placeholder="Northwind Logistics"
                labelSuffix={isManualEntry ? undefined : 'From GST'}
                hint="Shown on GST and PAN records."
                error={errors.organizationName?.message}
              />
              <TextInput
                {...register('shortName')}
                label="Short name"
                required
                placeholder="NWL"
                labelSuffix={isManualEntry ? undefined : 'From GST'}
                hint="2 to 50 characters. Used in employee codes."
                error={errors.shortName?.message}
              />
              <TextInput
                {...register('legalName')}
                label="Legal name"
                placeholder="Northwind Logistics Private Limited"
                labelSuffix={isManualEntry ? undefined : 'From GST'}
                hint="As shown on GST and PAN records."
              />
              <TextInput
                {...register('managerName')}
                label="Owner name"
                placeholder="Abhishek Digital"
                hint="Main account holder or authorized signatory."
              />
              <Controller
                name="industry"
                control={control}
                render={({ field }) => (
                  <Select
                    {...field}
                    label="Industry type"
                    required
                    options={industryOptions}
                    placeholder="Select an industry"
                    hint="Sets the primary industry for internal teams."
                    labelSuffix={isManualEntry ? undefined : 'From GST'}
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
              <TextInput
                {...register('phone')}
                label="Phone number"
                type="tel"
                placeholder="+91"
                hint="Main office line."
              />
              <TextInput
                {...register('email')}
                label="Email"
                type="email"
                placeholder="hr@example.com"
                hint="Official HR or corporate mailbox."
                error={errors.email?.message}
              />
              <TextInput
                {...register('website')}
                label="Website"
                type="url"
                placeholder="https://"
                hint="Use a public URL."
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
            <div className="core-form-grid core-form-grid--address">
              <TextInput
                {...register('addressLine1')}
                label="Address line 1"
                required
                placeholder="Building, street"
                labelSuffix={isManualEntry ? undefined : 'From GST'}
                hint="Registered office. Must match GST records."
                error={errors.addressLine1?.message}
              />
              <TextInput
                {...register('addressLine2')}
                label="Address line 2"
                placeholder="Area, landmark"
                hint="Area or landmark."
                error={errors.addressLine2?.message}
              />
              <TextInput
                {...register('postalCode')}
                label="PIN code"
                required
                inputMode="numeric"
                hint="Zip or postal code."
                error={errors.postalCode?.message}
              />
              <TextInput
                {...register('city')}
                label="City"
                required
                hint="Match the registered city."
                error={errors.city?.message}
              />
              <TextInput
                {...register('state')}
                label="State"
                required
                labelSuffix={isManualEntry ? undefined : 'From GST'}
                hint="Match GST state records."
                error={errors.state?.message}
              />
              <TextInput
                {...register('country')}
                label="Country"
                required
                hint="Primary operating country."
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
              {isManualEntry && !state?.gstNumber ? null : (
                <TextInput
                  {...register('gstNumber')}
                  label="GST number (GSTIN)"
                  placeholder="15-character GSTIN"
                  labelSuffix={isManualEntry ? undefined : 'From GST'}
                  hint={isManualEntry ? undefined : 'Verified with GST registry. Active.'}
                  error={errors.gstNumber?.message}
                />
              )}
              <TextInput
                {...register('pan')}
                label="PAN"
                error={errors.pan?.message}
                placeholder="10-character PAN"
                labelSuffix={isManualEntry ? undefined : 'From GST'}
                hint="Permanent Account Number."
              />
              <TextInput
                {...register('cin')}
                label="CIN"
                placeholder="Corporate identity number"
                hint="21 characters. Refer to MCA for exact format."
              />
              <TextInput
                {...register('tan')}
                label="TAN"
                error={errors.tan?.message}
                placeholder="Tax deduction account number"
                hint="10 characters. e.g. ABCD12345C"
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
              <div className="core-logo-preview">
                <span>Logo</span>
                <input
                  {...register('logo')}
                  className="core-logo-preview__file"
                  type="file"
                  accept="image/png,image/jpeg"
                  aria-label="Upload Logo"
                />
                <div className="core-logo-preview__value">
                  <span className="core-logo-preview__image" aria-hidden="true">
                    NW
                  </span>
                  <span className="core-logo-preview__meta">
                    <strong>northwind-logo.png</strong>
                    <small>512 x 512 px · 65 KB</small>
                    <small>Replace</small>
                  </span>
                </div>
                {errors.logo ? <span className="field__error">{errors.logo.message}</span> : null}
              </div>
              <label className="core-upload-field">
                <span>Organization stamp</span>
                <input
                  {...register('stamp')}
                  type="file"
                  accept="image/png,image/jpeg"
                  aria-label="Upload Organization stamp"
                />
                <small>PNG or JPG</small>
                {errors.stamp ? <span className="field__error">{errors.stamp.message}</span> : null}
              </label>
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
