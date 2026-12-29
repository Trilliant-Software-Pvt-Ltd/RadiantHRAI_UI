import { useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Icon } from '@iconify/react';
import trash2 from '@iconify-icons/lucide/trash-2';
import { Checkbox } from '@/shared/components/forms/Checkbox';
import { TextInput } from '@/shared/components/forms/TextInput';
import { ToggleSwitch } from '@/shared/components/forms/ToggleSwitch';
import { Button } from '@/shared/components/ui/Button';
import { StatusChip } from '@/shared/components/ui/StatusChip';
import { DataTable } from '@/shared/components/tables/DataTable';
import { PageHeader } from '@/shared/components/ui/PageHeader';
import { ConfirmationDialog } from '@/shared/components/dialogs/ConfirmationDialog';
import { Drawer } from '@/shared/components/dialogs/Drawer';
import { useToast } from '@/shared/components/feedback/ToastContext';
import { PencilIcon } from '@/admin/feature/core-settings/components/PencilIcon';
import { SetupProgress } from '@/admin/feature/core-settings/components/SetupProgress';
import { operatingStates } from '@/admin/feature/core-settings/data/coreSettingsData';
import { countryDetailsSchema, locationSchema } from '@/admin/validations/core-settings/schemas';

const initialCountry = {
  id: 'india',
  name: 'India',
  code: 'IN',
  nationality: 'Indian',
  currency: 'Indian Rupee (INR)',
  currencySymbol: '₹',
  timeZone: '(UTC+05:30) Asia/Kolkata',
  isDefault: true,
};

function LocationEditor({ kind, onCancel, onAddCountry }) {
  const { showToast } = useToast();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({ resolver: zodResolver(locationSchema), defaultValues: { name: '', code: '' } });
  const isState = kind === 'state';

  return (
    <form
      className="core-drawer-form"
      onSubmit={handleSubmit((values) => {
        if (!isState) {
          onAddCountry(values);
          return;
        }
        showToast({
          type: 'warning',
          title: 'State not saved',
          description: 'Saving locations is not available in this preview.',
        });
      })}
      noValidate
    >
      <p className="core-drawer-section-title">{isState ? 'State details' : 'Country details'}</p>
      <TextInput
        {...register('name')}
        label={isState ? 'State name' : 'Country name'}
        required
        error={errors.name?.message}
      />
      <TextInput
        {...register('code')}
        label={isState ? 'Short code' : 'Country code'}
        required
        error={errors.code?.message}
      />
      {isState ? (
        <>
          {/* <TextInput {...register('gst')} label="GST code" /> */}
          <ToggleSwitch {...register('professionalTax')} label="Professional tax" />
          <ToggleSwitch {...register('lwf')} label="LWF" />
        </>
      ) : (
        <>
          <TextInput {...register('nationality')} label="Nationality" />
          <TextInput {...register('currency')} label="Currency" />
          <TextInput {...register('currencySymbol')} label="Currency symbol" />
          <TextInput {...register('timeZone')} label="Time zone" />
        </>
      )}
      <footer className="core-drawer-footer">
        <Button variant="secondary" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit">Save {kind}</Button>
      </footer>
    </form>
  );
}

function CountryDetails({ country, active, onUpdate, onDelete }) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({ resolver: zodResolver(countryDetailsSchema), defaultValues: country });

  return (
    <section className="core-panel core-country-card" hidden={!active}>
      <form
        onSubmit={handleSubmit((values) => {
          onUpdate(country.id, values);
          reset(values);
        })}
        noValidate
      >
        <header className="core-panel__header">
          <div>
            <h2>Country details</h2>
            <p>Used for currency, nationality and date and time across your workspace.</p>
          </div>
          <div className="core-country-default">
            <Checkbox {...register('isDefault')} label="Default country" />
            <Button
              variant="danger"
              size="small"
              icon={<Icon icon={trash2} aria-hidden="true" />}
              onClick={() => onDelete(country)}
            >
              Delete country
            </Button>
          </div>
        </header>
        <div className="core-form-grid core-country-details">
          <TextInput {...register('name')} label="Country" required error={errors.name?.message} />
          <TextInput
            {...register('code')}
            label="Country code"
            required
            hint="ISO 2-letter code."
            error={errors.code?.message}
          />
          <TextInput {...register('nationality')} label="Nationality" />
          <TextInput {...register('currency')} label="Currency" />
          <TextInput {...register('currencySymbol')} label="Currency symbol" />
          <TextInput {...register('timeZone')} label="Time zone" />
        </div>
        <div className="core-country-actions">
          <Button type="submit">Update country</Button>
        </div>
      </form>
    </section>
  );
}

export default function CountriesStatesPage() {
  const [states, setStates] = useState(operatingStates);
  const [notice, setNotice] = useState('');
  const [adding, setAdding] = useState(null);
  const [editorVersion, setEditorVersion] = useState(0);
  const [countries, setCountries] = useState([initialCountry]);
  const [selectedCountryId, setSelectedCountryId] = useState(initialCountry.id);
  const [deletingCountry, setDeletingCountry] = useState(null);
  const nextCountryId = useRef(0);
  const countryTabsRef = useRef(null);
  const focusAfterDeletion = useRef(false);
  const isIndia = selectedCountryId === initialCountry.id;

  useEffect(() => {
    if (!focusAfterDeletion.current) return;
    focusAfterDeletion.current = false;
    const tabs = countryTabsRef.current;
    (
      tabs?.querySelector('[aria-current="page"]') ?? tabs?.querySelector('.core-country-tab-add')
    )?.focus();
  }, [selectedCountryId]);

  const openEditor = (kind) => {
    setEditorVersion((current) => current + 1);
    setAdding(kind);
  };
  const addCountry = (values) => {
    const id = `country-${++nextCountryId.current}`;
    setCountries((current) => [...current, { ...values, id, isDefault: false }]);
    setSelectedCountryId(id);
    setAdding(null);
    setNotice('Country added to this preview only.');
  };
  const updateCountry = (id, values) => {
    setCountries((current) =>
      current.map((country) => (country.id === id ? { ...country, ...values } : country)),
    );
    setNotice('Country updated in this preview only.');
  };
  const deleteCountry = () => {
    const remaining = countries.filter((country) => country.id !== deletingCountry.id);
    focusAfterDeletion.current = true;
    setCountries(remaining);
    setSelectedCountryId(remaining[0]?.id ?? null);
    if (deletingCountry.id === initialCountry.id) setStates([]);
    setDeletingCountry(null);
    setNotice('Country deleted from this preview only.');
  };

  const updateTax = (shortCode, key, value) => {
    setStates((current) =>
      current.map((state) => (state.shortCode === shortCode ? { ...state, [key]: value } : state)),
    );
  };
  const columns = [
    {
      key: 'name',
      header: 'State',
      render: (state) => (
        <span className="core-state-name">
          {state.name}
          {state.shortCode === 'MH' ? <StatusChip variant="info">Default</StatusChip> : null}
        </span>
      ),
    },
    { key: 'gst', header: 'GST code', accessor: 'gstCode' },
    { key: 'short', header: 'Short code', accessor: 'shortCode' },
    {
      key: 'pt',
      header: 'Professional tax',
      render: (state) => (
        <ToggleSwitch
          className="core-inline-toggle"
          aria-label={`Professional tax for ${state.name}`}
          checked={state.pt}
          onChange={(event) => updateTax(state.shortCode, 'pt', event.target.checked)}
        />
      ),
    },
    {
      key: 'lwf',
      header: 'LWF',
      render: (state) => (
        <ToggleSwitch
          className="core-inline-toggle"
          aria-label={`LWF for ${state.name}`}
          checked={state.lwf}
          onChange={(event) => updateTax(state.shortCode, 'lwf', event.target.checked)}
        />
      ),
    },
    { key: 'employees', header: 'Employees', accessor: 'employees' },
    {
      key: 'actions',
      header: '',
      render: (state) => (
        <div className="core-state-actions">
          <Button
            variant="text"
            size="small"
            className="core-catalog-table-edit"
            aria-label={`Edit ${state.name}`}
            onClick={() => {}}
          >
            <PencilIcon />
          </Button>
          <Button
            variant="text"
            size="small"
            className="core-catalog-table-edit"
            aria-label={`Delete ${state.name}`}
            title={`Delete ${state.name}`}
            onClick={() => setNotice('Deleting states is not available in this preview.')}
          >
            <Icon icon={trash2} aria-hidden="true" />
          </Button>
        </div>
      ),
    },
  ];

  return (
    <section className="core-page core-page--countries">
      <SetupProgress step={5} icon="◎" />
      <PageHeader
        title="Countries and states"
        description="Where you operate. State rules decide Professional Tax and Labour Welfare Fund deductions in payroll."
        actions={<Button onClick={() => openEditor('country')}>＋ Add country</Button>}
      />
      <p className="core-muted">
        Country changes are temporary and reset when you leave or refresh this page.
      </p>
      <div ref={countryTabsRef} className="core-country-tabs" aria-label="Countries">
        {countries.map((country) => (
          <button
            key={country.id}
            className={`core-country-tab${country.id === selectedCountryId ? ' is-active' : ''}`}
            type="button"
            aria-current={country.id === selectedCountryId ? 'page' : undefined}
            onClick={() => setSelectedCountryId(country.id)}
          >
            {country.name}{' '}
            {country.isDefault ? <StatusChip variant="info">Default</StatusChip> : null}
          </button>
        ))}
        <Button
          size="small"
          variant="secondary"
          className="core-country-tab-add"
          onClick={() => openEditor('country')}
        >
          ＋ Another country
        </Button>
      </div>
      {countries.map((country) => (
        <CountryDetails
          key={country.id}
          country={country}
          active={country.id === selectedCountryId}
          onUpdate={updateCountry}
          onDelete={setDeletingCountry}
        />
      ))}
      {!countries.length ? (
        <p className="core-muted">No countries added. Add a country to continue.</p>
      ) : null}
      {selectedCountryId !== null ? (
        <section className="core-panel core-state-panel">
          <header className="core-panel__header">
            <div>
              <h2>States you operate in</h2>
              <p>
                {isIndia
                  ? `${states.length} of 36 states and union territories added.`
                  : 'No states added for this country.'}
              </p>
            </div>
            <div className="core-button-row">
              {isIndia ? (
                <Button
                  size="small"
                  variant="secondary"
                  onClick={() =>
                    setNotice('The full state catalog is not available in this preview.')
                  }
                >
                  Add all 36
                </Button>
              ) : null}
              <Button size="small" onClick={() => openEditor('state')}>
                ＋ Add state
              </Button>
            </div>
          </header>
          <DataTable
            caption="States, tax settings and employee totals"
            columns={columns}
            rows={isIndia ? states : []}
            rowKey="shortCode"
            emptyMessage="No states to display."
          />
          {isIndia ? (
            <p className="core-muted core-state-note">
              <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
                <circle cx="8" cy="8" r="6" />
                <path d="M8 7v4m0-6h.01" />
              </svg>
              PT and LWF are switched on from the latest state rules. Change them only if your
              payroll team advises.
            </p>
          ) : null}
        </section>
      ) : null}
      {notice ? (
        <p className="core-inline-notice" role="status">
          {notice}
        </p>
      ) : null}
      <Drawer
        open={adding !== null}
        title={adding === 'state' ? 'Add state' : 'Add country'}
        onClose={() => setAdding(null)}
      >
        {adding ? (
          <LocationEditor
            key={editorVersion}
            kind={adding}
            onCancel={() => setAdding(null)}
            onAddCountry={addCountry}
          />
        ) : null}
      </Drawer>
      <ConfirmationDialog
        open={Boolean(deletingCountry)}
        title={`Delete ${deletingCountry?.name ?? 'country'}?`}
        description={
          deletingCountry?.id === initialCountry.id
            ? 'This removes the country and its states from the temporary preview.'
            : 'This removes the country from the temporary preview.'
        }
        confirmText="Yes, delete"
        confirmVariant="danger"
        onConfirm={deleteCountry}
        onCancel={() => setDeletingCountry(null)}
      />
    </section>
  );
}
