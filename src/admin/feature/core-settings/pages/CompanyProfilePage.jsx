import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useLocation, useNavigate, useOutletContext } from 'react-router-dom';
import { zodResolver } from '@hookform/resolvers/zod';
import { Select } from '@/shared/components/forms/Select';
import { TextInput } from '@/shared/components/forms/TextInput';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Button } from '@/shared/components/ui/Button';
import { PageHeader } from '@/shared/components/ui/PageHeader';
import { SetupProgress } from '@/admin/feature/core-settings/components/SetupProgress';

import { companyProfileSchema } from '@/admin/validations/core-settings/schemas';

const industries = [
  { value: 'information-technology', label: 'Information Technology and Services' },
  { value: 'professional-services', label: 'Professional Services' },
  { value: 'manufacturing', label: 'Manufacturing' },
  { value: 'other', label: 'Other' },
];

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
  const [notice, setNotice] = useState('');
  const activeSection = Math.max(
    0,
    profileSections.findIndex((_, index) => hash === `#profile-${index}`),
  );
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(companyProfileSchema),
    defaultValues: {
      organizationName: 'Northwind Logistics',
      shortName: 'NWL',
      legalName: 'Northwind Logistics Private Limited',
      ownerName: 'Company administrator',
      industry: 'information-technology',
      establishedDate: '2016-10-21',
      phone: '',
      email: '',
      addressLine1: '',
      addressLine2: '',
      pinCode: '',
      city: '',
      state: '',
      country: 'India',
      gstin: '',
      pan: '',
      cin: '',
      tan: '',
      website: '',
      linkedin: '',
      instagram: '',
    },
  });

  const showPreviewNotice = handleSubmit(() => {
    setNotice('Preview only: profile changes were not sent or saved.');
  });
  const openSetupOverview = () => {
    outletContext?.setShowSetupPreview?.(true);
    navigate('/core-settings/setup');
  };
  const saveAndGoToOverview = handleSubmit(() => {
    setNotice('Preview only: profile changes were not sent or saved.');
    openSetupOverview();
  });

  return (
    <form className="core-page core-page--profile" onSubmit={showPreviewNotice} noValidate>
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
          title="Company profile"
          description="Northwind Logistics · Sample data, preview only"
          actions={
            <>
              <Button size="small" variant="secondary" onClick={openSetupOverview}>
                Cancel
              </Button>
              <Button size="small" type="submit">
                Save changes
              </Button>
            </>
          }
        />
      </div>
      <div className="core-profile-layout">
        <nav className="core-profile-tabs" aria-label="Company profile sections">
          <p>4 of 5 sections complete</p>
          {profileSections.map((section, index) => (
            <a
              href={`#profile-${index}`}
              key={section}
              className={activeSection === index ? 'is-active' : undefined}
              aria-current={activeSection === index ? 'location' : undefined}
            >
              <span className={index < 4 ? 'is-complete' : ''} aria-hidden="true">
                {index < 4 ? '✓' : ''}
              </span>
              {section}
            </a>
          ))}
        </nav>
        <div className="core-profile-content">
          <AlertBanner
            variant="ai"
            className="core-profile-preview-banner"
            icon="✦"
            title="Sample company details"
            description="No GST registry lookup was performed. You can edit these fields."
            action={
              <Button size="small" variant="secondary" disabled title="No registry lookup to undo">
                Undo
              </Button>
            }
          />
          {notice ? (
            <p className="core-inline-notice" role="status">
              {notice}
            </p>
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
                hint="Shown across your workspace, on payslips and letters."
                error={errors.organizationName?.message}
              />
              <TextInput
                {...register('shortName')}
                label="Short name"
                required
                hint="2 to 10 letters or numbers. Used in employee codes, e.g. NWL-0042."
                error={errors.shortName?.message}
              />
              <TextInput
                {...register('legalName')}
                label="Legal name"
                required
                hint="Exactly as on PAN or the certificate of incorporation."
                error={errors.legalName?.message}
              />
              <TextInput
                {...register('ownerName')}
                label="Owner name"
                hint="Founder, director or authorized signatory."
              />
              <Select
                {...register('industry')}
                label="Industry type"
                required
                options={industries}
                hint="Example setting for leave and attendance templates."
                error={errors.industry?.message}
              />
              <TextInput
                {...register('establishedDate')}
                label="Established date"
                type="date"
                hint="Date of incorporation. Cannot be in the future."
              />
            </div>
          </section>

          <section className="core-panel core-profile-section" id="profile-1">
            <header className="core-panel__header">
              <div>
                <h2>Contact and social</h2>
                <p>How employees and candidates reach the company.</p>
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
              />
              <TextInput
                {...register('linkedin')}
                label="LinkedIn"
                placeholder="linkedin.com/company/"
              />
              <TextInput
                {...register('instagram')}
                label="Instagram"
                placeholder="instagram.com/"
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
              />
              <TextInput
                {...register('addressLine2')}
                label="Address line 2"
                placeholder="Area, landmark"
              />
              <TextInput {...register('pinCode')} label="PIN code" required inputMode="numeric" />
              <TextInput {...register('city')} label="City" required />
              <Select
                {...register('state')}
                label="State"
                required
                options={[
                  { value: 'maharashtra', label: 'Maharashtra' },
                  { value: 'karnataka', label: 'Karnataka' },
                  { value: 'telangana', label: 'Telangana' },
                  { value: 'delhi', label: 'Delhi' },
                ]}
                placeholder="Select a state"
              />
              <Select
                {...register('country')}
                label="Country"
                required
                options={[
                  { value: 'India', label: 'India' },
                  { value: 'United States', label: 'United States' },
                ]}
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
                {...register('gstin')}
                label="GST number (GSTIN)"
                placeholder="15-character GSTIN"
                hint="Used for payroll and compliance filings."
              />
              <TextInput
                {...register('pan')}
                label="PAN"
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
              {['Logo', 'Company stamp'].map((label) => (
                <label className="core-upload-field" key={label}>
                  <span>{label}</span>
                  <input type="file" accept="image/png,image/jpeg" aria-label={`Upload ${label}`} />
                  <small>PNG or JPG · files are not saved in this preview.</small>
                </label>
              ))}
            </div>
          </section>
          <div className="core-form-footer">
            <Button size="small" variant="secondary" onClick={openSetupOverview}>
              Cancel
            </Button>
            <Button size="small" variant="secondary" onClick={saveAndGoToOverview}>
              Save and go to overview
            </Button>
            <Button size="small" type="submit">
              Save and continue to Entities ›
            </Button>
          </div>
        </div>
      </div>
    </form>
  );
}
