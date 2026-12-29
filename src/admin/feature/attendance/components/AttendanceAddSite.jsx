import { useEffect, useId, useRef, useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Icon } from '@iconify/react';
import mapPin from '@iconify-icons/lucide/map-pin';
import send from '@iconify-icons/lucide/send';
import { Select } from '@/shared/components/forms/Select';
import { TextInput } from '@/shared/components/forms/TextInput';
import { Button } from '@/shared/components/ui/Button';
import mapPlaceholder from '@/admin/feature/attendance/site-map-placeholder.svg';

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
  const selectedOrg = organizations.find((item) => item.name === organization);

  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  const unavailable = () => setNotice('Map and address lookup are not available in this preview.');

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
              placeholder="Search a place, street or PIN code"
              hint="Address lookup is not available in this preview."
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
        <section className="attendance-site-card" aria-labelledby="attendance-site-map-title">
          <header className="attendance-site-card__header attendance-site-card__header--map">
            <div>
              <h2 id="attendance-site-map-title">Location on map</h2>
              <p>Map selection is not available in this preview.</p>
            </div>
            <span className="attendance-site-map__badge">No pin yet</span>
          </header>
          <div className="attendance-site-map">
            <img className="attendance-site-map__image" src={mapPlaceholder} alt="" />
            <div className="attendance-site-map__types" aria-label="Map display">
              <button type="button" className="is-current" onClick={unavailable}>
                Map
              </button>
              <button type="button" onClick={unavailable}>
                Satellite
              </button>
            </div>
            <Button
              className="attendance-site-map__location"
              size="small"
              variant="secondary"
              icon={<Icon icon={send} />}
              onClick={unavailable}
            >
              Use my location
            </Button>
            <div className="attendance-site-map__message">
              <Icon icon={mapPin} aria-hidden="true" />
              Map preview only. Enter coordinates in the form.
            </div>
            <div className="attendance-site-map__zoom">
              <button type="button" aria-label="Zoom in" onClick={unavailable}>
                +
              </button>
              <button type="button" aria-label="Zoom out" onClick={unavailable}>
                −
              </button>
            </div>
          </div>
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
