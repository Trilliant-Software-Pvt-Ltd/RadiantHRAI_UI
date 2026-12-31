import { useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { useLocation, useNavigate, useOutletContext } from 'react-router-dom';
import { zodResolver } from '@hookform/resolvers/zod';
import { Icon } from '@iconify/react';
import circleAlert from '@iconify-icons/lucide/circle-alert';
import circleCheck from '@iconify-icons/lucide/circle-check';
import lockKeyhole from '@iconify-icons/lucide/lock-keyhole';
import { Select } from '@/shared/components/forms/Select';
import { TextInput } from '@/shared/components/forms/TextInput';
import { SearchField } from '@/shared/components/forms/SearchField';
import { FileUpload } from '@/shared/components/forms/FileUpload';
import { AlertBanner } from '@/shared/components/ui/AlertBanner';
import { Button } from '@/shared/components/ui/Button';
import { StickySidebar } from '@/shared/components/ui/StickySidebar';
import { PageHeader } from '@/shared/components/ui/PageHeader';
import { useToast } from '@/shared/components/feedback/ToastContext';
import { SetupProgress } from '@/admin/feature/core-settings/components/SetupProgress';
import { industryOptions } from '@/admin/feature/core-settings/data/coreSettingsData';
import { useCreateOrganization } from '@/admin/feature/core-settings/hooks/useCreateOrganization';
import { useCreatedGstinProfile } from '@/admin/feature/core-settings/hooks/useGstinLookup';
import {
  useOrganizationProfile,
  useUpdateOrganization,
} from '@/admin/feature/core-settings/hooks/useOrganizationProfile';
import {
  companyProfileSchema,
  gstCompanyProfileSchema,
} from '@/admin/validations/core-settings/schemas';

const profileSections = [
  'Organization details',
  'Contact and social',
  'Address',
  'Registration',
  'Branding',
];

const profileFieldSections = {
  organizationName: ['Organization name', 'Organization details'],
  shortName: ['Short name', 'Organization details'],
  industry: ['Industry type', 'Organization details'],
  phone: ['Phone number', 'Contact and social'],
  email: ['Email', 'Contact and social'],
  website: ['Website', 'Contact and social'],
  addressLine1: ['Address line 1', 'Address'],
  addressLine2: ['Address line 2', 'Address'],
  postalCode: ['PIN code', 'Address'],
  city: ['City', 'Address'],
  state: ['State', 'Address'],
  country: ['Country', 'Address'],
  gstNumber: ['GST number', 'Registration'],
  pan: ['PAN', 'Registration'],
  tan: ['TAN', 'Registration'],
  logo: ['Logo', 'Branding'],
  stamp: ['Company stamp', 'Branding'],
};

export default function CompanyProfilePage() {
  const { search } = useLocation();
  const { selectedOrganization } = useOutletContext() ?? {};
  const isEditing = new URLSearchParams(search).get('edit') === '1';
  const profile = useOrganizationProfile(selectedOrganization, isEditing);

  if (isEditing) {
    if (
      typeof selectedOrganization?.encryptedId !== 'string' ||
      !selectedOrganization.encryptedId.trim()
    ) {
      return (
        <div className="core-page core-page--profile">
          <AlertBanner
            variant="warning"
            title="Organization profile is unavailable"
            description="Select an organization with an encrypted ID to edit its profile."
          />
        </div>
      );
    }
    if (profile.isLoading) return <p role="status">Loading organization profile...</p>;
    if (profile.isError) {
      return (
        <div className="core-page core-page--profile">
          <AlertBanner
            variant="error"
            title="Could not load organization profile"
            description={profile.error.message}
          />
          <Button variant="secondary" onClick={() => profile.refetch()}>
            Try again
          </Button>
        </div>
      );
    }
    if (!profile.data) return <p role="status">Loading organization profile...</p>;
  }

  return (
    <CompanyProfileForm
      key={isEditing ? selectedOrganization.encryptedId : 'create'}
      editProfile={isEditing ? profile.data : null}
      selectedOrganization={isEditing ? selectedOrganization : null}
    />
  );
}

function CompanyProfileForm({ editProfile, selectedOrganization }) {
  const { showToast } = useToast();
  const navigate = useNavigate();
  const { hash, state } = useLocation();
  const createdProfile = useCreatedGstinProfile();
  const isEditing = Boolean(editProfile);
  const isManualEntry =
    !isEditing &&
    (state?.manualEntry === true ||
      window.sessionStorage.getItem('organizationManualEntry') === 'true');
  const isLockedProfile = !isEditing && Boolean(createdProfile) && !isManualEntry;
  const [noticeVisible, setNoticeVisible] = useState(true);
  const [savedBranding, setSavedBranding] = useState({ logo: null, stamp: null });
  const outletContext = useOutletContext();
  const { create, isPending: isCreating, error: createError } = useCreateOrganization();
  const update = useUpdateOrganization();
  const isPending = isCreating || update.isPending;
  const error = isEditing ? update.error : createError;
  const activeSection = Math.max(
    0,
    profileSections.findIndex((_, index) => hash === `#profile-${index}`),
  );
  const {
    register,
    control,
    handleSubmit,
    getValues,
    reset,
    setValue,
    formState: { errors, dirtyFields, isSubmitted },
  } = useForm({
    resolver: zodResolver(isLockedProfile ? gstCompanyProfileSchema : companyProfileSchema),
    defaultValues: isEditing
      ? {
          ...editProfile,
          industry:
            industryOptions.find((option) => option.label === editProfile.industry)?.value ??
            editProfile.industry,
        }
      : isLockedProfile
        ? {
            organizationName: createdProfile.organizationName,
            shortName: createdProfile.shortName,
            legalName: createdProfile.legalName,
            managerName: '',
            industry: createdProfile.industry,
            establishedDate: createdProfile.establishedDate,
            phone: '',
            email: '',
            website: '',
            addressLine1: createdProfile.addressLine1,
            addressLine2: createdProfile.addressLine2,
            postalCode: createdProfile.postalCode,
            city: createdProfile.city,
            state: createdProfile.state,
            country: createdProfile.country,
            gstNumber: createdProfile.gstNumber,
            pan: createdProfile.pan,
            cin: '',
            tan: createdProfile.tan,
            logo: null,
            stamp: null,
          }
        : isManualEntry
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
              logo: null,
              stamp: null,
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
              logo: null,
              stamp: null,
            },
  });

  const profileValues = useWatch({ control });
  const hasValue = (field) =>
    typeof profileValues[field] === 'string' && profileValues[field].trim().length > 0;
  const completedSections = [
    ['organizationName', 'shortName', 'industry', ...(isLockedProfile ? ['legalName'] : [])].every(
      hasValue,
    ),
    isLockedProfile
      ? ['phone', 'email'].every(hasValue)
      : ['phone', 'email', 'website'].some(hasValue),
    ['addressLine1', 'postalCode', 'city', 'state', 'country'].every(hasValue),
    isLockedProfile
      ? ['gstNumber', 'pan'].every(hasValue)
      : ['gstNumber', 'pan', 'cin', 'tan'].some(hasValue),
    Boolean(
      profileValues.logo ||
      profileValues.stamp ||
      savedBranding.logo ||
      savedBranding.stamp ||
      editProfile?.logoPreview ||
      editProfile?.stampPreview,
    ),
  ];
  const errorFields = (isLockedProfile || isEditing) && isSubmitted ? Object.keys(errors) : [];
  const dirtyCount = Object.keys(dirtyFields).length;
  const firstError = errorFields[0];
  const firstErrorLocation = profileFieldSections[firstError];
  const errorDescription =
    errorFields.length === 1 && firstErrorLocation
      ? firstError === 'email' && profileValues.email?.trim()
        ? 'Email in Contact and social needs a full address. Nothing has been saved yet.'
        : `${firstErrorLocation[0]} in ${firstErrorLocation[1]}: ${errors[firstError].message} Nothing has been saved yet.`
      : 'Please check the highlighted fields. Nothing has been saved yet.';
  const cancel = () => navigate('/core-settings/setup');
  if (
    !isEditing &&
    !isManualEntry &&
    !createdProfile &&
    window.sessionStorage.getItem('organizationGstCreated') === 'true'
  ) {
    return (
      <div className="core-page core-page--profile">
        <AlertBanner
          variant="warning"
          title="Company profile is unavailable"
          description="The confirmed details were held in memory and are no longer available. Profile loading and updates are not connected yet."
        />
        <Button variant="secondary" onClick={cancel}>
          Setup overview
        </Button>
      </div>
    );
  }
  const submit = handleSubmit((values, event) => {
    if (isEditing) {
      if (isPending) return;
      if (Object.keys(dirtyFields).length === 0) {
        showToast({ type: 'warning', title: 'No changes to save' });
        return;
      }
      const industry = industryOptions.find((option) => option.value === values.industry);
      const savedFiles = {
        logo: dirtyFields.logo ? values.logo : null,
        stamp: dirtyFields.stamp ? values.stamp : null,
      };
      update.mutate(
        {
          encryptedId: selectedOrganization.encryptedId,
          values: { ...values, industry: industry?.label ?? values.industry },
          dirtyFields: { ...dirtyFields },
        },
        {
          onSuccess: () => {
            const currentValues = getValues();
            setSavedBranding((previous) => ({
              logo: savedFiles.logo || previous.logo,
              stamp: savedFiles.stamp || previous.stamp,
            }));
            reset({
              ...values,
              logo: savedFiles.logo ? null : values.logo,
              stamp: savedFiles.stamp ? null : values.stamp,
            });
            for (const [field, value] of Object.entries(values)) {
              if (currentValues[field] !== value) {
                setValue(field, currentValues[field], { shouldDirty: true });
              }
            }
            showToast({ type: 'success', title: 'Organization updated' });
            outletContext?.refreshOrganizations?.();
          },
        },
      );
      return;
    }
    if (isLockedProfile) {
      showToast({
        type: 'warning',
        title: 'No changes were saved',
        description: 'Profile updates are not available yet.',
      });
      return;
    }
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
    <form
      className={`core-page core-page--profile${isLockedProfile ? ' core-page--profile-locked' : ''}`}
      onSubmit={submit}
      noValidate
    >
      <SetupProgress
        step={1}
        icon="▤"
        previous={{ label: 'Setup overview', to: '/core-settings/setup' }}
        next={{ label: 'Entities', to: '/core-settings/entities' }}
      />

      <div className="core-profile-heading">
        <span className="core-company-logo" aria-hidden="true">
          {isEditing
            ? (profileValues.shortName || '').slice(0, 3).toUpperCase()
            : isLockedProfile
              ? (createdProfile.shortName || '').slice(0, 3).toUpperCase()
              : 'NW'}
        </span>
        <PageHeader
          title={isLockedProfile ? 'Company profile' : 'Organization profile'}
          description={
            isEditing
              ? profileValues.organizationName
              : isLockedProfile
                ? createdProfile.organizationName
                : 'Northwind Logistics · Last saved 8 Dec 2026, 13:40 PM by Abhishek Digital'
          }
          actions={
            <>
              {isLockedProfile && dirtyCount > 0 ? (
                <span className="core-profile-unsaved">
                  {dirtyCount} unsaved {dirtyCount === 1 ? 'change' : 'changes'}
                </span>
              ) : null}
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
        <StickySidebar
          as="nav"
          className="core-profile-tabs"
          aria-label="Organization profile sections"
        >
          <p>
            {isLockedProfile ? (
              `${completedSections.filter(Boolean).length} of 5 sections complete`
            ) : (
              <>
                Organization profile
                <br />
                sections
              </>
            )}
          </p>
          {profileSections.map((section, index) => (
            <a
              href={`#profile-${index}`}
              key={section}
              className={activeSection === index ? 'is-active' : undefined}
              aria-current={activeSection === index ? 'location' : undefined}
            >
              <span
                aria-hidden="true"
                className={completedSections[index] ? 'is-complete' : undefined}
              >
                {completedSections[index] ? '✓' : isLockedProfile ? '' : index + 1}
              </span>
              {section}
            </a>
          ))}
        </StickySidebar>
        <div className="core-profile-content">
          {errorFields.length ? (
            <AlertBanner
              variant="error"
              icon={<Icon icon={circleAlert} />}
              title={`Fix ${errorFields.length} ${errorFields.length === 1 ? 'field' : 'fields'} to save`}
              description={errorDescription}
              className="core-profile-validation-banner"
            />
          ) : isLockedProfile && noticeVisible ? (
            <div className="core-profile-notice core-profile-notice--locked" role="status">
              <span className="core-profile-notice__icon" aria-hidden="true">
                i
              </span>
              <div>
                <strong>Verified details are locked</strong>
                <span>
                  Organization name, short name, legal name, industry type and registration numbers
                  are used in payroll and statutory filings, so they can&apos;t be edited here.
                </span>
              </div>
              <button
                type="button"
                aria-label="Dismiss locked fields notice"
                onClick={() => setNoticeVisible(false)}
              >
                ×
              </button>
            </div>
          ) : !isEditing && !isLockedProfile && !isManualEntry ? (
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
          ) : null}
          {error ? (
            <AlertBanner
              variant="error"
              title={isEditing ? 'Could not update organization' : 'Could not create organization'}
              description={error.message}
            />
          ) : null}
          <section className="core-panel core-profile-section" id="profile-0">
            <header className="core-panel__header">
              <div>
                <h2>Organization details</h2>
                <p>Who you are, as employees and authorities will see it.</p>
              </div>
              {isLockedProfile ? (
                <span className="core-profile-lock-badge">
                  <Icon icon={lockKeyhole} aria-hidden="true" /> 4 fields locked
                </span>
              ) : null}
            </header>
            <div className="core-form-grid">
              <TextInput
                {...register('organizationName')}
                label="Organization name"
                required
                readOnly={isLockedProfile}
                className={isLockedProfile ? 'core-profile-locked-control' : ''}
                placeholder="Northwind Logistics"
                labelSuffix={isEditing || isManualEntry || isLockedProfile ? undefined : 'From GST'}
                hint={
                  isLockedProfile
                    ? 'Shown across your workspace, on payslips and letters.'
                    : 'Shown on GST and PAN records.'
                }
                error={errors.organizationName?.message}
              />
              <TextInput
                {...register('shortName')}
                label="Short name"
                required
                readOnly={isLockedProfile}
                className={isLockedProfile ? 'core-profile-locked-control' : ''}
                placeholder="NWL"
                labelSuffix={isEditing || isManualEntry || isLockedProfile ? undefined : 'From GST'}
                hint={
                  isLockedProfile
                    ? '2 to 10 letters or numbers. Used in employee codes, e.g. NWL-0042.'
                    : '2 to 50 characters. Used in employee codes.'
                }
                error={errors.shortName?.message}
              />
              {!isEditing ? (
                <TextInput
                  {...register('legalName')}
                  label="Legal name"
                  required={isLockedProfile}
                  readOnly={isLockedProfile}
                  className={isLockedProfile ? 'core-profile-locked-control' : ''}
                  placeholder="Northwind Logistics Private Limited"
                  labelSuffix={isManualEntry ? undefined : 'From GST'}
                  hint={
                    isLockedProfile
                      ? 'Exactly as on PAN or the certificate of incorporation.'
                      : 'As shown on GST and PAN records.'
                  }
                />
              ) : null}
              <TextInput
                {...register('managerName')}
                label="Owner name"
                placeholder="Abhishek Digital"
                hint="Main account holder or authorized signatory."
              />
              <TextInput
                {...register('establishedDate')}
                label="Established date"
                type="date"
                hint={
                  isLockedProfile
                    ? 'Date of incorporation. Cannot be in the future.'
                    : 'Date of incorporation.'
                }
              />
              {isLockedProfile ? (
                <TextInput
                  {...register('industry')}
                  label="Industry type"
                  required
                  readOnly
                  className="core-profile-locked-control"
                  hint="Sets default leave and attendance templates."
                />
              ) : (
                <Controller
                  name="industry"
                  control={control}
                  render={({ field }) => (
                    <Select
                      {...field}
                      label="Industry type"
                      required
                      options={
                        isEditing &&
                        editProfile.industry &&
                        !industryOptions.some((option) => option.label === editProfile.industry)
                          ? [
                              ...industryOptions,
                              { value: editProfile.industry, label: editProfile.industry },
                            ]
                          : industryOptions
                      }
                      placeholder="Select an industry"
                      hint="Sets the primary industry for internal teams."
                      labelSuffix={isEditing || isManualEntry ? undefined : 'From GST'}
                      error={errors.industry?.message}
                    />
                  )}
                />
              )}
            </div>
          </section>

          <section className="core-panel core-profile-section" id="profile-1">
            <header className="core-panel__header">
              <div>
                <h2>Contact and social</h2>
                <p>
                  {isLockedProfile
                    ? 'How employees and candidates reach the company.'
                    : 'How employees and candidates reach the organization.'}
                </p>
              </div>
            </header>
            <div className="core-form-grid">
              <TextInput
                {...register('phone')}
                label="Phone number"
                type="tel"
                required={isLockedProfile}
                placeholder="+91"
                hint="Main office line."
                error={errors.phone?.message}
              />
              <TextInput
                {...register('email')}
                label="Email"
                type="email"
                required={isLockedProfile}
                placeholder="hr@example.com"
                hint={
                  isLockedProfile && errors.email
                    ? undefined
                    : isLockedProfile
                      ? 'Official address, not a personal inbox.'
                      : 'Official HR or corporate mailbox.'
                }
                error={
                  isLockedProfile && errors.email ? (
                    <>
                      <Icon icon={circleAlert} aria-hidden="true" /> {errors.email.message}
                    </>
                  ) : (
                    errors.email?.message
                  )
                }
              />
              <TextInput
                {...register('website')}
                label="Website"
                type="url"
                placeholder="https://"
                hint={isLockedProfile ? undefined : 'Use a public URL.'}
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
                labelSuffix={
                  isEditing || isManualEntry || (isLockedProfile && !createdProfile.addressLine1)
                    ? undefined
                    : 'From GST'
                }
                hint={isLockedProfile ? undefined : 'Registered office. Must match GST records.'}
                error={errors.addressLine1?.message}
              />
              <TextInput
                {...register('addressLine2')}
                label="Address line 2"
                placeholder="Area, landmark"
                hint="Area or landmark."
                error={errors.addressLine2?.message}
              />
              <SearchField
                {...register('postalCode')}
                label="PIN code"
                required
                inputMode="numeric"
                hint={isLockedProfile ? 'Enter the PIN code.' : 'Zip or postal code.'}
                error={errors.postalCode?.message}
              />
              <TextInput
                {...register('city')}
                label="City"
                required
                hint={isLockedProfile ? undefined : 'Match the registered city.'}
                error={errors.city?.message}
              />
              <TextInput
                {...register('state')}
                label="State"
                required
                labelSuffix={isEditing || isManualEntry || isLockedProfile ? undefined : 'From GST'}
                hint={
                  isLockedProfile
                    ? 'Drives Professional Tax, LWF and the GST state code.'
                    : 'Match GST state records.'
                }
                error={errors.state?.message}
              />
              <TextInput
                {...register('country')}
                label="Country"
                required
                hint={isLockedProfile ? undefined : 'Primary operating country.'}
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
              {isLockedProfile ? (
                <span className="core-profile-lock-badge">
                  <Icon icon={lockKeyhole} aria-hidden="true" /> Locked
                </span>
              ) : null}
            </header>
            <div className="core-form-grid">
              {isManualEntry && !state?.gstNumber ? null : (
                <TextInput
                  {...register('gstNumber')}
                  label="GST number (GSTIN)"
                  required={isLockedProfile}
                  readOnly={isLockedProfile}
                  className={isLockedProfile ? 'core-profile-locked-control' : ''}
                  placeholder="15-character GSTIN"
                  labelSuffix={
                    isEditing || isManualEntry || isLockedProfile ? undefined : 'From GST'
                  }
                  hint={
                    isLockedProfile ? (
                      <>
                        {createdProfile.registrationStatus ? (
                          <span className="core-profile-verification">
                            <Icon icon={circleCheck} aria-hidden="true" />
                            Verified with GST registry · {createdProfile.registrationStatus}
                          </span>
                        ) : null}
                        15 characters. The first 2 digits must match the state.
                      </>
                    ) : isManualEntry || isEditing ? undefined : (
                      'Verified with GST registry. Active.'
                    )
                  }
                  error={errors.gstNumber?.message}
                />
              )}
              <TextInput
                {...register('pan')}
                label="PAN"
                required={isLockedProfile}
                readOnly={isLockedProfile}
                className={isLockedProfile ? 'core-profile-locked-control' : ''}
                error={errors.pan?.message}
                placeholder="10-character PAN"
                labelSuffix={isEditing || isManualEntry || isLockedProfile ? undefined : 'From GST'}
                hint={
                  isLockedProfile ? (
                    <>
                      {createdProfile.pan &&
                      createdProfile.gstNumber?.slice(2, 12).toUpperCase() ===
                        createdProfile.pan.toUpperCase() ? (
                        <span className="core-profile-verification">
                          <Icon icon={circleCheck} aria-hidden="true" />
                          Matches characters 3 to 12 of GSTIN
                        </span>
                      ) : null}
                      10 characters, e.g. ABCDE1234F. Needed for TDS and Form 16.
                    </>
                  ) : (
                    'Permanent Account Number.'
                  )
                }
              />
              <TextInput
                {...register('cin')}
                label="CIN"
                readOnly={isLockedProfile}
                className={isLockedProfile ? 'core-profile-locked-control' : ''}
                placeholder="Corporate identity number"
                hint={
                  isLockedProfile
                    ? '21 characters. Companies only; firms and LLPs can skip it.'
                    : '21 characters. Refer to MCA for exact format.'
                }
              />
              <TextInput
                {...register('tan')}
                label="TAN"
                readOnly={isLockedProfile}
                className={isLockedProfile ? 'core-profile-locked-control' : ''}
                error={errors.tan?.message}
                placeholder="Tax deduction account number"
                hint={
                  isLockedProfile
                    ? '10 characters, e.g. ABCD12345E. Needed to file TDS returns.'
                    : '10 characters. e.g. ABCD12345C'
                }
              />
            </div>
          </section>

          <section className="core-panel core-profile-section" id="profile-4">
            <header className="core-panel__header">
              <div>
                <h2>Branding</h2>
                <p>
                  {isLockedProfile
                    ? 'Entities use these unless they upload their own.'
                    : 'Used on letters, payslips and employee documents.'}
                </p>
              </div>
            </header>
            <div className="core-branding-grid">
              <Controller
                name="logo"
                control={control}
                render={({ field }) => (
                  <FileUpload
                    {...field}
                    label="Logo"
                    existingPreview={editProfile?.logoPreview}
                    existingFile={savedBranding.logo}
                    accept="image/png,image/jpeg"
                    uploadHint="PNG or JPG"
                    description={
                      isLockedProfile
                        ? 'Square image, at least 200 × 200 px. Shown in the header, payslips and letters.'
                        : 'Shown in the header, payslips and letters.'
                    }
                    error={errors.logo?.message}
                  />
                )}
              />
              <Controller
                name="stamp"
                control={control}
                render={({ field }) => (
                  <FileUpload
                    {...field}
                    label="Company stamp"
                    existingPreview={editProfile?.stampPreview}
                    existingFile={savedBranding.stamp}
                    accept={isLockedProfile ? 'image/png' : 'image/png,image/jpeg'}
                    uploadHint={
                      isLockedProfile
                        ? 'PNG with a transparent background, up to 1 MB'
                        : 'PNG or JPG'
                    }
                    description="Printed on offer letters, experience letters and Form 16."
                    error={errors.stamp?.message}
                  />
                )}
              />
            </div>
            {isEditing ? (
              <p className="core-muted">
                Existing logo and stamp files are kept unless you upload replacements.
              </p>
            ) : null}
          </section>
          <div className="core-form-footer">
            <Button size="small" variant="secondary" onClick={cancel} disabled={isPending}>
              Cancel
            </Button>
            {isLockedProfile || isEditing ? (
              <Button size="small" type="submit" disabled={isPending}>
                Save changes
              </Button>
            ) : (
              <>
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
              </>
            )}
          </div>
        </div>
      </div>
    </form>
  );
}
