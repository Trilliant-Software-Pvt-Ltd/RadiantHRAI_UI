import { Controller } from 'react-hook-form';
import { TextInput } from '@/shared/components/forms/TextInput';
import { Select } from '@/shared/components/forms/Select';
import { Checkbox } from '@/shared/components/forms/Checkbox';
import { operatingStates } from '@/admin/feature/core-settings/data/coreSettingsData';

export function EntityForm({
  organizationName,
  register,
  control,
  errors,
  sameAddress,
  onSameAddressChange,
  useOrganizationBranding,
  isNew,
  organizationAddress,
  hasOrganizationAddress,
}) {
  return (
    <div className="core-structure-card__form">
      <p className="core-structure-section-title">Entity details</p>
      <div className="core-entity-form-grid">
        <TextInput
          label="Organization"
          value={organizationName}
          disabled
          hint="Locked because you are adding from this organization."
        />
        <span aria-hidden="true" />
        <TextInput
          {...register('name')}
          label="Entity name"
          required
          error={errors.name?.message}
        />
        <TextInput
          {...register('code')}
          label="Entity code"
          required
          hint="Suggested from the name. Editable."
          error={errors.code?.message}
        />
      </div>
      <p className="core-structure-section-title">Address</p>
      <p className="core-field-hint">
        {sameAddress && !hasOrganizationAddress
          ? 'The selected organization has an incomplete address. Uncheck the box to enter an entity address.'
          : 'Website is not saved yet.'}
      </p>
      <Checkbox
        {...register('sameAddress', { onChange: onSameAddressChange })}
        label="Same address as organization"
        error={!hasOrganizationAddress ? errors.sameAddress?.message : undefined}
      />
      {!isNew ? (
        <TextInput
          {...register('address')}
          label="Address"
          required
          readOnly={sameAddress}
          hint="The complete address returned by the entity API."
          error={errors.address?.message}
        />
      ) : sameAddress ? (
        <div
          key="organization-address"
          className="core-entity-form-grid core-entity-form-grid--address"
        >
          <TextInput label="Address line 1" value={organizationAddress?.address ?? ''} disabled />
          <TextInput label="PIN code" value={organizationAddress?.pinCode ?? ''} disabled />
          <TextInput label="City" value={organizationAddress?.city ?? ''} disabled />
          <TextInput label="State" value={organizationAddress?.state ?? ''} disabled />
        </div>
      ) : (
        <div key="manual-address" className="core-entity-form-grid core-entity-form-grid--address">
          <TextInput
            {...register('address')}
            label="Address line 1"
            required
            error={errors.address?.message}
          />
          <TextInput
            {...register('pinCode')}
            label="PIN code"
            required
            inputMode="numeric"
            error={errors.pinCode?.message}
          />
          <TextInput {...register('city')} label="City" required error={errors.city?.message} />
          <Controller
            name="state"
            control={control}
            render={({ field }) => (
              <Select
                {...field}
                label="State"
                required
                options={operatingStates.map((state) => ({
                  value: state.shortCode,
                  label: state.name,
                }))}
                error={errors.state?.message}
              />
            )}
          />
        </div>
      )}
      <p className="core-structure-section-title">Contact</p>
      <div className="core-entity-form-grid">
        <TextInput
          {...register('phone')}
          label="Phone number"
          required
          type="tel"
          error={errors.phone?.message}
        />
        <TextInput
          {...register('email')}
          label="Email"
          required
          type="email"
          error={errors.email?.message}
        />
      </div>
      <p className="core-structure-section-title">Branding</p>
      <Checkbox
        {...register('useOrganizationBranding')}
        label="Use organization logo and website"
      />
      <p className="core-field-hint">
        {isNew
          ? 'Untick to upload a separate logo and add a website for this entity.'
          : 'Logo replacement and website editing are not connected for existing entities.'}
      </p>
      {!useOrganizationBranding ? (
        <div className="core-entity-form-grid">
          <TextInput
            {...register('logo')}
            label="Logo"
            type="file"
            accept="image/png,image/jpeg"
            disabled={!isNew}
            hint={
              isNew
                ? 'Optional PNG or JPG image.'
                : 'Logo replacement is unavailable for existing entities.'
            }
            error={errors.logo?.message}
          />
          <TextInput
            {...register('website')}
            label="Website"
            type="url"
            placeholder="https://"
            disabled
          />
        </div>
      ) : null}
    </div>
  );
}
