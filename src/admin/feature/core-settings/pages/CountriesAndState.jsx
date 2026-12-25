import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Checkbox } from '@/shared/components/forms/Checkbox';
import { TextInput } from '@/shared/components/forms/TextInput';
import { ToggleSwitch } from '@/shared/components/forms/ToggleSwitch';
import { Button } from '@/shared/components/ui/Button';
import { StatusChip } from '@/shared/components/ui/StatusChip';
import { DataTable } from '@/shared/components/tables/DataTable';
import { PageHeader } from '@/shared/components/ui/PageHeader';
import { Drawer } from '@/shared/components/dialogs/Drawer';
import { useToast } from '@/shared/components/feedback/ToastContext';
import { PencilIcon } from '@/admin/feature/core-settings/components/PencilIcon';
import { SetupProgress } from '@/admin/feature/core-settings/components/SetupProgress';
import { operatingStates } from '@/admin/feature/core-settings/data/coreSettingsData';
import { locationSchema } from '@/admin/validations/core-settings/schemas';

function LocationEditor({ kind, onCancel }) {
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
      onSubmit={handleSubmit(() =>
        showToast({
          type: 'warning',
          title: `${isState ? 'State' : 'Country'} not saved`,
          description: 'Saving locations is not available in this preview.',
        }),
      )}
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

export default function CountriesStatesPage() {
  const [states, setStates] = useState(operatingStates);
  const [notice, setNotice] = useState('');
  const [adding, setAdding] = useState(null);
  const [isDefaultCountry, setIsDefaultCountry] = useState(true);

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
      key: 'edit',
      header: '',
      render: (state) => (
        <Button
          variant="text"
          size="small"
          className="core-catalog-table-edit"
          aria-label={`Edit ${state.name}`}
          onClick={() => {}}
        >
          <PencilIcon />
        </Button>
      ),
    },
  ];

  return (
    <section className="core-page core-page--countries">
      <SetupProgress step={5} icon="◎" />
      <PageHeader
        title="Countries and states"
        description="Where you operate. State rules decide Professional Tax and Labour Welfare Fund deductions in payroll."
        actions={<Button onClick={() => setAdding('country')}>＋ Add country</Button>}
      />
      <div className="core-country-tabs" aria-label="Countries">
        <button className="core-country-tab is-active" type="button" aria-current="page">
          India <StatusChip variant="info">Default</StatusChip>
        </button>
        <Button
          size="small"
          variant="secondary"
          className="core-country-tab-add"
          onClick={() => setAdding('country')}
        >
          ＋ Another country
        </Button>
      </div>
      <section className="core-panel core-country-card">
        <header className="core-panel__header">
          <div>
            <h2>Country details</h2>
            <p>Used for currency, nationality and date and time across your workspace.</p>
          </div>
          <div className="core-country-default">
            <Checkbox
              label="Default country"
              checked={isDefaultCountry}
              onChange={(event) => {
                setIsDefaultCountry(event.target.checked);
              }}
            />
          </div>
        </header>
        <div className="core-form-grid core-country-details">
          <TextInput label="Country" defaultValue="India" required />
          <TextInput label="Country code" defaultValue="IN" required hint="ISO 2-letter code." />
          <TextInput label="Nationality" defaultValue="Indian" required />
          <TextInput label="Currency" defaultValue="Indian Rupee (INR)" required />
          <TextInput label="Currency symbol" defaultValue="₹" required />
          <TextInput label="Time zone" defaultValue="(UTC+05:30) Asia/Kolkata" required />
        </div>
      </section>
      <section className="core-panel core-state-panel">
        <header className="core-panel__header">
          <div>
            <h2>States you operate in</h2>
            <p>{states.length} of 36 states and union territories added.</p>
          </div>
          <div className="core-button-row">
            <Button
              size="small"
              variant="secondary"
              onClick={() => setNotice('The full state catalog is not available in this preview.')}
            >
              Add all 36
            </Button>
            <Button size="small" onClick={() => setAdding('state')}>
              ＋ Add state
            </Button>
          </div>
        </header>
        <DataTable
          caption="States, tax settings and employee totals"
          columns={columns}
          rows={states}
          rowKey="shortCode"
        />
        <p className="core-muted core-state-note">
          <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
            <circle cx="8" cy="8" r="6" />
            <path d="M8 7v4m0-6h.01" />
          </svg>
          PT and LWF are switched on from the latest state rules. Change them only if your payroll
          team advises.
        </p>
      </section>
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
        {adding ? <LocationEditor kind={adding} onCancel={() => setAdding(null)} /> : null}
      </Drawer>
    </section>
  );
}
