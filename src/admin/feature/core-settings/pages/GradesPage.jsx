import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Icon } from '@iconify/react';
import plus from '@iconify-icons/lucide/plus';
import trash2 from '@iconify-icons/lucide/trash-2';
import { SearchInput } from '@/shared/components/forms/SearchInput';
import { TextInput } from '@/shared/components/forms/TextInput';
import { Button } from '@/shared/components/ui/Button';
import { StickySidebar } from '@/shared/components/ui/StickySidebar';
import { PageHeader } from '@/shared/components/ui/PageHeader';
import { ConfirmationDialog } from '@/shared/components/dialogs/ConfirmationDialog';
import { useToast } from '@/shared/components/feedback/ToastContext';
import { SetupProgress } from '@/admin/feature/core-settings/components/SetupProgress';
import { PencilIcon } from '@/admin/feature/core-settings/components/PencilIcon';
import {
  useDeleteGrade,
  useGradeList,
  useSaveGrade,
} from '@/admin/feature/core-settings/hooks/useGradeList';
import { gradeSchema } from '@/admin/validations/core-settings/schemas';

const emptyGrade = { name: '', description: '' };

export default function GradesPage() {
  const { data, isLoading, isError, error, refetch } = useGradeList();
  const save = useSaveGrade();
  const remove = useDeleteGrade();
  const isBusy = save.isPending || remove.isPending;
  const { showToast } = useToast();
  const grades = data ?? [];
  const [query, setQuery] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [deletingGrade, setDeletingGrade] = useState(null);
  const {
    register,
    handleSubmit,
    reset,
    setFocus,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(gradeSchema),
    defaultValues: emptyGrade,
  });
  const clearForm = () => {
    setEditingId(null);
    save.reset();
    reset(emptyGrade);
  };
  const addGrade = () => {
    clearForm();
    setFocus('name');
  };
  const submit = handleSubmit((values) => {
    if (isBusy) return;
    save.mutate(
      { encryptedId: editingId, values },
      {
        onSuccess: (message) => {
          clearForm();
          showToast({ type: 'success', title: message });
        },
        onError: (saveError) => {
          if (saveError.status === 400) {
            showToast({ type: 'error', title: saveError.message });
          }
        },
      },
    );
  });
  const confirmDelete = () => {
    if (!deletingGrade || isBusy) return;
    remove.mutate(deletingGrade.id, {
      onSuccess: (message) => {
        if (editingId === deletingGrade.id) clearForm();
        setDeletingGrade(null);
        showToast({ type: 'success', title: message });
      },
    });
  };
  const filteredGrades = grades.filter((grade) =>
    grade.name.toLowerCase().includes(query.trim().toLowerCase()),
  );
  return (
    <section className="core-page core-page--grades">
      <SetupProgress
        step={4}
        icon="▣"
        previous={{ label: 'Departments', to: '/core-settings/departments' }}
        next={{ label: 'Designations', to: '/core-settings/designations' }}
      />
      <PageHeader
        title="Grades"
        description="Levels that designations are grouped under."
        actions={
          <Button onClick={addGrade} disabled={isBusy}>
            ＋ Add grade
          </Button>
        }
      />
      <div className="core-catalog-layout">
        <StickySidebar as="section" className="core-panel core-catalog-list" aria-label="Grades">
          <SearchInput
            className="core-search-field"
            label="Search grades"
            placeholder="Search grades"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
          <div className="core-grade-list__heading">
            <span>All grades</span>
            <span>{filteredGrades.length}</span>
          </div>
          {isLoading ? (
            <p className="core-empty-message" role="status">
              Loading grades...
            </p>
          ) : isError ? (
            <div>
              <p className="core-inline-notice" role="alert">
                {error.message}
              </p>
              <Button variant="secondary" onClick={() => refetch()}>
                Try again
              </Button>
            </div>
          ) : (
            filteredGrades.map((grade) => (
              <div
                className={`core-grade-list__item${editingId === grade.id ? ' is-selected' : ''}`}
                key={grade.id}
              >
                <div>
                  <strong>{grade.name}</strong>
                  <small>
                    {grade.designationCount == null
                      ? 'Designation count unavailable'
                      : `${grade.designationCount} ${grade.designationCount === 1 ? 'designation' : 'designations'}`}
                  </small>
                </div>
                <div className="core-grade-list__actions">
                  <Button
                    variant="text"
                    size="small"
                    aria-label={`Edit grade ${grade.name}`}
                    title="Edit grade"
                    disabled={isBusy}
                    onClick={() => {
                      save.reset();
                      setEditingId(grade.id);
                      reset({ name: grade.name, description: grade.description });
                      setFocus('name');
                    }}
                  >
                    <PencilIcon />
                  </Button>
                  <Button
                    variant="text"
                    size="small"
                    aria-label={`Add grade near ${grade.name}`}
                    title="Add grade"
                    onClick={addGrade}
                    disabled={isBusy}
                  >
                    <Icon icon={plus} aria-hidden="true" />
                  </Button>
                  <Button
                    variant="text"
                    size="small"
                    className="core-grade-list__delete"
                    aria-label={`Delete grade ${grade.name}`}
                    title={`Delete ${grade.name}`}
                    disabled={isBusy}
                    onClick={() => {
                      remove.reset();
                      setDeletingGrade(grade);
                    }}
                  >
                    <Icon icon={trash2} className="action-icon--delete" aria-hidden="true" />
                  </Button>
                </div>
              </div>
            ))
          )}
          {!isLoading && !isError && !filteredGrades.length ? (
            <p className="core-empty-message">
              {grades.length ? 'No grades match your search.' : 'No grades found.'}
            </p>
          ) : null}
        </StickySidebar>
        <form
          className="core-panel core-catalog-editor core-grade-editor"
          onSubmit={submit}
          noValidate
        >
          <header className="core-panel__header">
            <div>
              <h2>{editingId === null ? 'Add grade' : 'Edit grade'}</h2>
              <p>Enter the grade name and description.</p>
            </div>
          </header>
          <div className="core-grades__fields">
            <TextInput
              {...register('name')}
              label="Grade name"
              placeholder="e.g. L1 · Trainee"
              hint="Short and unique, e.g. L1 or Band A."
              required
              disabled={isBusy}
              error={errors.name?.message}
            />
            <TextInput
              {...register('description')}
              label="Description"
              placeholder="e.g. New joiners in their first year"
              hint="What sets this grade apart."
              required
              disabled={isBusy}
              error={errors.description?.message}
            />
          </div>
          {save.isError && save.error.status !== 400 ? (
            <p className="core-inline-notice" role="alert">
              {save.error.message}
            </p>
          ) : null}
          <div className="core-form-footer">
            <Button variant="secondary" size="small" onClick={clearForm} disabled={isBusy}>
              Clear
            </Button>
            <Button type="submit" size="small" loading={save.isPending} disabled={isBusy}>
              Save grade
            </Button>
          </div>
        </form>
      </div>
      <ConfirmationDialog
        open={Boolean(deletingGrade)}
        title={`Delete ${deletingGrade?.name ?? 'grade'}?`}
        description={
          <>
            This will delete the grade. Are you sure?
            {remove.isError ? (
              <span className="core-inline-notice" role="alert">
                {' '}
                {remove.error.message}
              </span>
            ) : null}
          </>
        }
        confirmText="Yes, delete"
        confirmVariant="danger"
        onConfirm={confirmDelete}
        onCancel={() => {
          setDeletingGrade(null);
          remove.reset();
        }}
        busy={remove.isPending}
      />
    </section>
  );
}
