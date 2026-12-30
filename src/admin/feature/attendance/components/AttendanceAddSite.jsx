import { useEffect, useId, useRef, useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Icon } from '@iconify/react';
import send from '@iconify-icons/lucide/send';
import { Select } from '@/shared/components/forms/Select';
import { TextInput } from '@/shared/components/forms/TextInput';
import { Button } from '@/shared/components/ui/Button';
import { AttendanceAddressSearch } from '@/admin/feature/attendance/components/AttendanceAddressSearch';
import { AttendanceLocationMap } from '@/admin/feature/attendance/components/AttendanceLocationMap';
import { useAttendanceGoogleMaps } from '@/admin/feature/attendance/hooks/useAttendanceGoogleMaps';

const coordinate = (label, min, max) =>
  z
    .string()
    .trim()
    .min(1, `Enter a ${label}.`)
    .refine(
      (value) =>
        value === '' ||
        (Number.isFinite(Number(value)) && Number(value) >= min && Number(value) <= max),
      {
        message: `Use a value from ${min} to ${max}.`,
      },
    );

const siteSchema = z.object({
  organization: z.string().min(1, 'Select an organization.'),
  entity: z.string().min(1, 'Select an entity.'),
  name: z.string().trim().min(1, 'Enter a site name.'),
  code: z.string().trim().min(1, 'Enter a site code.'),
  address: z.string().trim().min(1, 'Enter an address.'),
  latitude: coordinate('latitude', -90, 90),
  longitude: coordinate('longitude', -180, 180),
  radius: z.string().min(1, 'Select a boundary radius.'),
});

export function AttendanceAddSite({
  organizations,
  selectedOrganization,
  selectedEntity,
  onCancel,
  onPreviewSubmit,
}) {
  const formId = useId();
  const headingRef = useRef(null);
  const [notice, setNotice] = useState('');
  const { libraries, error: mapError } = useAttendanceGoogleMaps();
  const {
    control,
    register,
    handleSubmit,
    setValue,
    formState: { errors, isValid },
  } = useForm({
    resolver: zodResolver(siteSchema),
    mode: 'onChange',
    defaultValues: {
      organization: selectedOrganization.name,
      entity: selectedEntity?.name ?? '',
      name: '',
      code: '',
      address: '',
      latitude: '',
      longitude: '',
      radius: '200 metres',
    },
  });
  const organization = useWatch({ control, name: 'organization' });
  const latitude = useWatch({ control, name: 'latitude' });
  const longitude = useWatch({ control, name: 'longitude' });
  const selectedOrg = organizations.find((item) => item.name === organization);

  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  const selectLocation = (lat, lng) => {
    setValue('latitude', lat.toFixed(6), { shouldDirty: true, shouldValidate: true });
    setValue('longitude', lng.toFixed(6), { shouldDirty: true, shouldValidate: true });
    setNotice('');
  };

  const selectAddress = (address, lat, lng) => {
    setValue('address', address, { shouldDirty: true, shouldValidate: true });
    selectLocation(lat, lng);
  };

  const useMyLocation = () => {
    setNotice('');
    if (!navigator.geolocation) {
      setNotice('Location is not supported by this browser.');
      return;
    }

    navigator.geolocation.getCurrentPosition(
      ({ coords }) => selectLocation(coords.latitude, coords.longitude),
      (error) => {
        if (error.code === error.PERMISSION_DENIED) {
          setNotice('Location permission was denied.');
        } else if (error.code === error.POSITION_UNAVAILABLE) {
          setNotice('Your current location is unavailable.');
        } else {
          setNotice('Getting your location timed out.');
        }
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  };

  return (
    <section className="attendance-site-page" aria-labelledby="attendance-add-site-title">
      <header className="attendance-site-heading">
        <div>
          <h1 id="attendance-add-site-title" ref={headingRef} tabIndex={-1}>
            Add site
          </h1>
          <p>Punch methods and devices / Registered sites / Add site</p>
        </div>
        <div className="attendance-site-actions">
          <Button variant="secondary" onClick={onCancel}>
            Cancel
          </Button>
          <Button type="submit" form={formId} disabled={!isValid}>
            Save site
          </Button>
        </div>
      </header>
      <div className="attendance-site-columns">
        <section className="attendance-site-card" aria-labelledby="attendance-site-details-title">
          <header className="attendance-site-card__header">
            <h2 id="attendance-site-details-title">Site details</h2>
            <p>Where the site is and who it belongs to.</p>
          </header>
          <form
            id={formId}
            className="attendance-site-form"
            aria-label="Site details"
            noValidate
            onSubmit={handleSubmit((values) => {
              setNotice('Saving sites is not available in this preview. No site was saved.');
              onPreviewSubmit(values);
            })}
          >
            <div className="attendance-site-form__row">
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
                      setValue('entity', '', { shouldValidate: true });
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
                  />
                )}
              />
            </div>
            <div className="attendance-site-form__row">
              <TextInput
                {...register('name')}
                label="Site name"
                required
                error={errors.name?.message}
              />
              <TextInput
                {...register('code')}
                label="Site code"
                required
                error={errors.code?.message}
              />
            </div>
            <TextInput
              {...register('address')}
              label="Find address"
              type="search"
              required
              placeholder="Enter an address or select a search result"
              hint="You can edit the selected address."
              error={errors.address?.message}
            />
            <div className="attendance-site-form__row">
              <TextInput
                {...register('latitude')}
                label="Latitude"
                required
                inputMode="decimal"
                placeholder="Not set"
                error={errors.latitude?.message}
              />
              <TextInput
                {...register('longitude')}
                label="Longitude"
                required
                inputMode="decimal"
                placeholder="Not set"
                error={errors.longitude?.message}
              />
            </div>
            <Controller
              name="radius"
              control={control}
              render={({ field }) => (
                <Select
                  {...field}
                  label="Boundary radius"
                  required
                  options={[{ value: '200 metres', label: '200 metres' }]}
                  hint="50 to 1,000 metres. Phone location can be off by 20 metres or more."
                  error={errors.radius?.message}
                />
              )}
            />
            <div className="attendance-site-form__row">
              <TextInput label="State" value="From the pin" disabled readOnly />
              <TextInput label="Time zone" value="From the pin" disabled readOnly />
            </div>
            <p className="attendance-site-form__hint">
              State and time zone come from the pin. Location lookup is not connected.
            </p>
          </form>
        </section>
        <section
          className="attendance-site-card attendance-site-card--map"
          aria-labelledby="attendance-site-map-title"
        >
          <header className="attendance-site-card__header attendance-site-card__header--map">
            <div>
              <h2 id="attendance-site-map-title">Location on map</h2>
              <p>Click the map to place the site pin.</p>
            </div>
            <AttendanceAddressSearch places={libraries?.places} onSelect={selectAddress} />
          </header>
          <div className="attendance-site-map">
            <AttendanceLocationMap
              libraries={libraries}
              latitude={latitude}
              longitude={longitude}
              onSelect={selectLocation}
            />
            <Button
              className="attendance-site-map__location"
              size="small"
              variant="secondary"
              icon={<Icon icon={send} />}
              onClick={useMyLocation}
            >
              Use my location
            </Button>
          </div>
          {mapError ? (
            <p className="attendance-inline-notice" role="alert">
              {mapError}
            </p>
          ) : !libraries ? (
            <p className="attendance-inline-notice" role="status">
              Loading Google Maps and address search…
            </p>
          ) : null}
        </section>
      </div>
      {notice ? (
        <p className="attendance-inline-notice" role="status">
          {notice}
        </p>
      ) : null}
    </section>
  );
}
