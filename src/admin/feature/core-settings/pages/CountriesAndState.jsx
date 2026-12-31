import { useState, useEffect } from 'react';
import { Controller, useForm } from 'react-hook-form';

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

//import { operatingStates } from '@/admin/feature/core-settings/data/coreSettingsData';
import { locationSchema } from '@/admin/validations/core-settings/schemas';
import {
  useCountryList,
  useCountryById,
  useSaveCountry,
  useStateList,
  useStateById,
  useCountryOptions,
  useSaveState,
  useDeleteCountry,
  useDeleteState,
} from '@/admin/feature/core-settings/hooks/useCountryStateList';
import { Select } from '@/shared/components/forms/Select';


function LocationEditor({ kind, onCancel, onSaveCountry, isSavingCountry,
  selectedState,
  isStateDetailsLoading,
  isStateDetailsError,
  stateDetailsError,
  onSaveState,
  isSavingState,
}) {
  //const { showToast } = useToast();

  //country dropdown
  const {
    data: countryOptions = [],
    isLoading: isCountryOptionsLoading,
    isError: isCountryOptionsError,
    error: countryOptionsError,
  } = useCountryOptions();

  const {
    register,
    control,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(locationSchema),
    defaultValues: {
      name: '',
      code: '',
      nationality: '',
      currency: '',
      currencySymbol: '',
      timeZone: '',
      isDefault: false,
      isDeactivated: false,
      countryId: '',
      professionalTax: false,
      lwf: false,
      gst: '',
    },
  });

  const isState = kind === 'state' || kind === 'edit-state';

  //state by id
  useEffect(() => {
    if (kind === 'edit-state' && selectedState) {
      reset({
        name: selectedState.name ?? '',
        code: selectedState.code ?? '',
        countryId: String(selectedState.countryId ?? ''),
        gst: selectedState.gst ?? '',
        professionalTax: selectedState.professionalTax ?? false,
        lwf: selectedState.lwf ?? false,
        isDefault: selectedState.isDefault ?? false,
        isDeactivated: selectedState.isDeactivated ?? false,
      });
    } else if (kind === 'state') {
      reset({
        name: '',
        code: '',
        countryId: '',
        gst: '',
        professionalTax: false,
        lwf: false,
        isDefault: false,
        isDeactivated: false,
      });
    }
  }, [kind, selectedState, reset]);

  const onSubmit = async (data) => {
    if (isState) {
      if (!data.countryId) {
        setError('countryId', {
          type: 'manual',
          message: 'Please select a country.',
        });
        return;
      }

      await onSaveState(data);
      return;
    }

    await onSaveCountry(data);
  };

  return (
    <form
      className="core-drawer-form"
onSubmit={handleSubmit(onSubmit)}
      noValidate
    >
      <p className="core-drawer-section-title">
        {isState ? 'State details' : 'Country details'}
      </p>

      {kind === 'edit-state' && isStateDetailsLoading && (
        <p role="status">Loading state details...</p>
      )}

      {kind === 'edit-state' && isStateDetailsError && (
        <p role="alert">
          {stateDetailsError?.message || 'Unable to load state details.'}
        </p>
      )}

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
          <TextInput {...register('gst')} label="GST code" />
          <ToggleSwitch {...register('professionalTax')} label="Professional tax" />
          <ToggleSwitch {...register('lwf')} label="LWF" />

          <Controller
  name="countryId"
  control={control}
  render={({ field }) => (
    <Select
      name={field.name}
      ref={field.ref}
      value={field.value ?? ''}
      onBlur={field.onBlur}
      onChange={(event) => {
        const selectedValue =
          event?.target?.value ?? event;

        console.log(
          'Dropdown selected country:',
          selectedValue
        );

        field.onChange(String(selectedValue));
      }}
      label="Country"
      options={countryOptions.map((country) => ({
        label: country.name,
        value: String(country.id),
      }))}
      required
      disabled={
        isCountryOptionsLoading ||
        isCountryOptionsError
      }
      error={errors.countryId?.message}
    />
  )}
/>
        </>
      ) : (
        <>
          <TextInput {...register('nationality')} label="Nationality" />
          <TextInput {...register('currency')} label="Currency" />
          <TextInput {...register('currencySymbol')} label="Currency symbol" />
          <TextInput {...register('timeZone')} label="Time zone" />

          <Checkbox
            label="Default country"
            {...register('isDefault')}

          />
        </>
      )}
      <footer className="core-drawer-footer">
        <Button variant="secondary" onClick={onCancel}>
          Cancel
        </Button>
        {isState ? (
          <Button
            type="submit"
            disabled={
              isSubmitting ||
              isSavingState ||
              isCountryOptionsLoading ||
              isCountryOptionsError ||
              (kind === 'edit-state' &&
                (isStateDetailsLoading ||
                  isStateDetailsError ||
                  !selectedState))
            }
          >
            {isSubmitting || isSavingState
              ? 'Saving...'
              : kind === 'edit-state'
                ? 'Update state'
                : 'Save state'}
          </Button>
        ) : (
          <Button
            type="submit"
            disabled={isSavingCountry || isSubmitting}
          >
            {isSavingCountry || isSubmitting
              ? 'Saving...'
              : 'Save country'}
          </Button>
        )}

      </footer>
    </form>
  );
}

/*function CountryDetails({ country, active, onUpdate, onDelete }) {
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
}*/

export default function CountriesStatesPage() {
  const { showToast } = useToast();
  //const [states, setStates] = useState(operatingStates);
  const [notice, setNotice] = useState('');
  const [adding, setAdding] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
const [selectedStateId, setSelectedStateId] = useState(null);

const openEditor = (kind) => {
  setAdding(kind);

  if (kind !== 'edit-state') {
    setSelectedStateId(null);
  }
};

  // Country List API
  const {
    data: countries = [],
    isLoading: isCountriesLoading,
    isError: isCountriesError,
    error: countriesError,
    refetch: refetchCountries,
  } = useCountryList();

  // State List API
  const {
    data: states = [],
    isLoading: isStatesLoading,
    isError: isStatesError,
    error: statesError,
    refetch: refetchStates,
  } = useStateList();

  //state by id
  const {
    data: selectedState,
    isLoading: isStateDetailsLoading,
    isError: isStateDetailsError,
    error: stateDetailsError,
  } = useStateById(selectedStateId);

  const {
    mutateAsync: saveCountry,
    isPending: isSavingCountry,
  } = useSaveCountry();

  const {
    mutateAsync: saveState,
    isPending: isSavingState,
  } = useSaveState();

  const {
  mutateAsync: removeCountry,
  isPending: isDeletingCountry,
} = useDeleteCountry();

const {
  mutateAsync: removeState,
  isPending: isDeletingState,
} = useDeleteState();

  const handleSaveCountry = async (data) => {
    try {
      const response = await saveCountry({ country: data });

      setAdding(null);

      showToast({
        type: 'success',
        title: 'Country saved successfully',
        description: response?.Message || 'Country has been added.',
      });
    } catch (error) {
  const responseData = error?.response?.data;

  const message =
    responseData?.Message ||
    responseData?.message ||
    responseData?.data?.Message ||
    responseData?.data?.message ||
    error?.message ||
    'Unable to save country.';

  showToast({
    type: 'error',
    title: 'Country not saved',
    description: message,
  });
}
  };

  //save update state
  const handleSaveState = async (data) => {
    try {
      const isEdit = adding === 'edit-state';

      const response = await saveState({
        state: data,
        encryptedId: isEdit ? selectedStateId : '',
      });

      setAdding(null);
      setSelectedStateId(null);

      showToast({
        type: 'success',
        title: isEdit
          ? 'State updated successfully'
          : 'State saved successfully',
        description:
          response?.Message ||
          (isEdit
            ? 'State has been updated.'
            : 'State has been added.'),
      });
    } catch (error) {
      showToast({
        type: 'error',
        title: 'State not saved',
        description:
          error?.response?.data?.Message ||
          error?.message ||
          'Unable to save state.',
      });
    }
  };

  const handleUpdateCountry = async (data) => {
  try {
    const response = await saveCountry({
      country: data,
      encryptedId: selectedCountryId,
    });

    showToast({
      type: 'success',
      title: 'Country updated successfully',
      description: response?.Message || 'Country has been updated.',
    });
  } catch (error) {
    showToast({
      type: 'error',
      title: 'Country not updated',
      description:
        error?.response?.data?.Message ||
        error?.message ||
        'Unable to update country.',
    });
  }
};

const handleDelete = async () => {
  if (!deleteTarget?.item?.id) return;

  try {
    const { type, item } = deleteTarget;

    if (type === 'country') {
      await removeCountry(item.id);
    } else {
      await removeState(item.id);
    }

    setDeleteTarget(null);

    showToast({
      type: 'success',
      title: `${type === 'country' ? 'Country' : 'State'} deleted successfully`,
      description: `${item.name} has been deleted.`,
    });
  } catch (error) {
    showToast({
      type: 'error',
      title: 'Delete failed',
      description:
        error?.response?.data?.Message ||
        error?.message ||
        'Unable to delete.',
    });
  }
};

  // Track selected country tab
  const [selectedCountryId, setSelectedCountryId] = useState(null);

  //get by id
  const {
    data: selectedCountry,
    isLoading: isCountryDetailsLoading,
    isError: isCountryDetailsError,
    error: countryDetailsError,
  } = useCountryById(selectedCountryId);

  const {
  register: registerCountry,
  handleSubmit: handleCountrySubmit,
  reset: resetCountry,
} = useForm({
  defaultValues: {
    name: '',
    code: '',
    nationality: '',
    currency: '',
    currencySymbol: '',
    timeZone: '',
    isDefault: false,
  },
});

  useEffect(() => {
    if (selectedCountry) {
      resetCountry({
        name: selectedCountry.name ?? '',
        code: selectedCountry.code ?? '',
        nationality: selectedCountry.nationality ?? '',
        currency: selectedCountry.currency ?? '',
        currencySymbol: selectedCountry.currencySymbol ?? '',
        timeZone: selectedCountry.timeZone ?? '',
        isDefault: selectedCountry.isDefault ?? false,
      });
    }
  }, [selectedCountry, resetCountry]);

  useEffect(() => {
    if (!countries.length) {
      setSelectedCountryId(null);
      return;
    }

    setSelectedCountryId((currentId) => {
      const exists = countries.some(
        (country) => country.id === currentId
      );

      if (exists) {
        return currentId;
      }

      const defaultCountry = countries.find(
        (country) => country.isDefault
      );

      return defaultCountry?.id ?? countries[0].id;
    });
  }, [countries]);


  const columns = [
    {
      key: 'name',
      header: 'State',
      render: (state) => (
        <span className="core-state-name">
          {state.name}
          {state.isDefault && (
            <StatusChip variant="info">Default</StatusChip>
          )}
        </span>
      ),
    },
    {
      key: 'gst',
      header: 'GST code',
      accessor: 'gst',
    },
    {
      key: 'code',
      header: 'Short code',
      accessor: 'code',
    },
    {
      key: 'professionalTax',
      header: 'Professional tax',
      render: (state) => (
        <ToggleSwitch
          className="core-inline-toggle"
          aria-label={`Professional tax for ${state.name}`}
          checked={state.professionalTax}
          disabled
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
          disabled
        />
      ),
    },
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
    onClick={() => {
      setSelectedStateId(state.id);
      setAdding('edit-state');
    }}
  >
    <PencilIcon />
  </Button>

  <Button
    variant="text"
    size="small"
    className="core-catalog-table-edit core-state-delete"
    aria-label={`Delete ${state.name}`}
    title={`Delete ${state.name}`}
    onClick={() => setDeleteTarget({ type: 'state', item: state })}
    disabled={isDeletingState}
  >
    <Icon
      icon={trash2}
      className="action-icon--delete"
      aria-hidden="true"
    />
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
      {isCountriesLoading ? (
        <p className="core-empty-message" role="status">
          Loading countries...
        </p>
      ) : isCountriesError ? (
        <div className="core-inline-notice" role="alert">
          <p>{countriesError?.message || 'Unable to load countries.'}</p>

          <Button
            size="small"
            variant="secondary"
            onClick={() => refetchCountries()}
          >
            Try again
          </Button>
        </div>
      ) : (
        <div className="core-country-tabs" aria-label="Countries">

          {countries.map((country) => (
            <button
              key={country.id}
              type="button"
              className={`core-country-tab${selectedCountryId === country.id ? ' is-active' : ''
                }`}
              aria-current={selectedCountryId === country.id ? 'page' : undefined}
              onClick={() => setSelectedCountryId(country.id)}
            >
              {country.name}

              {country.isDefault && (
                <StatusChip variant="info">
                  Default
                </StatusChip>
              )}
            </button>
          ))}

          <Button
            size="small"
            variant="secondary"
            className="core-country-tab-add"
            onClick={() => setAdding('country')}
          >
            ＋ Another country
          </Button>

        </div>
      )}

      <section className="core-panel core-country-card">
  <form onSubmit={handleCountrySubmit(handleUpdateCountry)} noValidate>
    <header className="core-panel__header">
      <div>
        <h2>Country details</h2>
        <p>
          Used for currency, nationality and date and time across your workspace.
        </p>
      </div>

      <div className="core-country-default">
        <Checkbox
          label="Default country"
          {...registerCountry('isDefault')}
        />

        <Button
          type="button"
          variant="text"
          size="small"
          aria-label="Delete country"
          title="Delete country"
          disabled={!selectedCountry || isCountryDetailsLoading || isDeletingCountry}
          onClick={() =>
            setDeleteTarget({ type: 'country', item: selectedCountry })
          }
        >
          <Icon
            icon={trash2}
            className="action-icon--delete"
            width={18}
            height={18}
            aria-hidden="true"
          />
        </Button>
      </div>
    </header>

    {isCountryDetailsLoading ? (
      <p role="status">Loading country details...</p>
    ) : isCountryDetailsError ? (
      <p role="alert">
        {countryDetailsError?.message || 'Unable to load country details.'}
      </p>
    ) : selectedCountry ? (
      <>
        <div className="core-form-grid core-country-details">
          <TextInput
            {...registerCountry('name')}
            label="Country"
            required
          />

          <TextInput
            {...registerCountry('code')}
            label="Country code"
            required
            hint="ISO 2-letter code."
          />

          <TextInput
            {...registerCountry('nationality')}
            label="Nationality"
          />

          <TextInput
            {...registerCountry('currency')}
            label="Currency"
          />

          <TextInput
            {...registerCountry('currencySymbol')}
            label="Currency symbol"
          />

          <TextInput
            {...registerCountry('timeZone')}
            label="Time zone"
          />
        </div>

        <div className="core-country-actions">
          <Button
            type="submit"
            disabled={isSavingCountry || isCountryDetailsLoading}
          >
            {isSavingCountry ? 'Updating...' : 'Update country'}
          </Button>
        </div>
      </>
    ) : (
      <p>Select a country to view its details.</p>
    )}
  </form>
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
        {isStatesLoading ? (
          <p className="core-empty-message" role="status">
            Loading states...
          </p>
        ) : isStatesError ? (
          <div className="core-inline-notice" role="alert">
            <p>{statesError?.message || 'Unable to load states.'}</p>

            <Button
              size="small"
              variant="secondary"
              onClick={() => refetchStates()}
            >
              Try again
            </Button>
          </div>
        ) : (
          <DataTable
            caption="States, tax settings and employee totals"
            columns={columns}
            rows={states}
            rowKey="id"
          />
        )}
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
        title={
          adding === 'edit-state'
            ? 'Edit state'
            : adding === 'state'
              ? 'Add state'
              : 'Add country'
        }
        onClose={() => {
          setAdding(null);
          setSelectedStateId(null);
        }}
      >
        {adding ? (
          <LocationEditor
kind={adding}
onCancel={() => {
  setAdding(null);
  setSelectedStateId(null);
}}
onSaveCountry={handleSaveCountry}
isSavingCountry={isSavingCountry}
selectedState={selectedState}
isStateDetailsLoading={isStateDetailsLoading}
isStateDetailsError={isStateDetailsError}
stateDetailsError={stateDetailsError}
onSaveState={handleSaveState}
isSavingState={isSavingState}
          />
        ) : null}
      </Drawer>
      <ConfirmationDialog
  open={Boolean(deleteTarget)}
  title={`Delete ${deleteTarget?.item?.name ?? 'item'}?`}
  description={
    deleteTarget?.type === 'country'
      ? 'Are you sure you want to delete this country?'
      : 'Are you sure you want to delete this state?'
  }
  confirmText={
    isDeletingCountry || isDeletingState
      ? 'Deleting...'
      : 'Yes, delete'
  }
  confirmVariant="danger"
  onConfirm={handleDelete}
  onCancel={() => setDeleteTarget(null)}
/>
    </section>
  );
}
