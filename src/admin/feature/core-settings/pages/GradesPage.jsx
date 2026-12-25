import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Icon } from '@iconify/react';
import plus from '@iconify-icons/lucide/plus';
import trash2 from '@iconify-icons/lucide/trash-2';
import { SearchInput } from '@/shared/components/forms/SearchInput';
import { TextInput } from '@/shared/components/forms/TextInput';
import { Button } from '@/shared/components/ui/Button';
import { PageHeader } from '@/shared/components/ui/PageHeader';
import { ConfirmationDialog } from '@/shared/components/dialogs/ConfirmationDialog';
import { useToast } from '@/shared/components/feedback/ToastContext';
import { SetupProgress } from '@/admin/feature/core-settings/components/SetupProgress';
import { PencilIcon } from '@/admin/feature/core-settings/components/PencilIcon';
import {
  hasDuplicateGradeName,
  useGradePreview,
} from '@/admin/feature/core-settings/hooks/useGradePreview';
import { gradeSchema } from '@/admin/validations/core-settings/schemas';

const emptyGrade = { name: '', description: '' };

export default function GradesPage() {
  const { grades, saveGrade, deleteGrade } = useGradePreview();
  const { showToast } = useToast();
  const [query, setQuery] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const {
    register,
    handleSubmit,
    reset,
    setError,
    setFocus,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(gradeSchema),
    defaultValues: emptyGrade,
  });
  const clearForm = () => {
    setEditingId(null);
    reset(emptyGrade);
  };
  const addGrade = () => {
    setFocus('name');
    clearForm();
  };
  const submit = handleSubmit((values) => {
    if (hasDuplicateGradeName(grades, editingId, values.name)) {
      setError(
        'name',
        { message: 'A grade with this name already exists.' },
        { shouldFocus: true },
      );
      return;
    }
    saveGrade(editingId, values);
    showToast({
      type: 'information',
      title: editingId ? 'Grade preview updated' : 'Grade added to preview',
      description: 'Changes are temporary and are not saved to the server.',
    });
    clearForm();
  });
  const filteredGrades = grades.filter((grade) =>
    grade.name.toLowerCase().includes(query.trim().toLowerCase()),
  );
  const deletingGrade = grades.find((grade) => grade.id === deletingId);
  const confirmDelete = () => {
    if (!deletingGrade || deletingGrade.designationCount > 0) {
      setDeletingId(null);
      showToast({
        type: 'warning',
        title: 'Grade not removed',
        description: 'The grade is unavailable or has linked designations.',
      });
      return;
    }
    deleteGrade(deletingGrade.id);
    if (editingId === deletingGrade.id) clearForm();
    setDeletingId(null);
    showToast({
      type: 'information',
      title: 'Grade removed from preview',
      description: 'Changes are temporary and are not saved to the server.',
    });
  };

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
        description="Levels that designations are grouped under. Changes are temporary preview only."
        actions={<Button onClick={addGrade}>＋ Add grade</Button>}
      />
      <div className="core-catalog-layout">
        <section className="core-panel core-catalog-list" aria-label="Preview grades">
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
          {filteredGrades.map((grade) => (
            <div
              className={`core-grade-list__item${editingId === grade.id ? ' is-selected' : ''}`}
              key={grade.id}
            >
              <div>
                <strong>{grade.name}</strong>
                <small>
                  {grade.designationCount}{' '}
                  {grade.designationCount === 1 ? 'designation' : 'designations'}
                </small>
              </div>
              <div className="core-grade-list__actions">
                <Button
                  variant="text"
                  size="small"
                  aria-label={`Edit grade ${grade.name}`}
                  title="Edit grade"
                  onClick={() => {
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
                >
                  <Icon icon={plus} aria-hidden="true" />
                </Button>
                <Button
                  variant="text"
                  size="small"
                  className="core-grade-list__delete"
                  aria-label={`Delete grade ${grade.name}`}
                  title={
                    grade.designationCount
                      ? 'Grades with designations cannot be removed in this preview.'
                      : `Delete ${grade.name}`
                  }
                  disabled={grade.designationCount > 0}
                  onClick={() => setDeletingId(grade.id)}
                >
                  <Icon icon={trash2} aria-hidden="true" />
                </Button>
              </div>
            </div>
          ))}
          {!filteredGrades.length ? (
            <p className="core-empty-message">No grades match your search.</p>
          ) : null}
        </section>
        <form
          className="core-panel core-catalog-editor core-grade-editor"
          onSubmit={submit}
          noValidate
        >
          <header className="core-panel__header">
            <div>
              <h2>{editingId ? 'Edit grade' : 'Add grade'}</h2>
              <p>Changes appear in this preview and are not saved to the server.</p>
            </div>
          </header>
          <div className="core-grades__fields">
            <TextInput
              {...register('name')}
              label="Grade name"
              placeholder="e.g. L1 · Trainee"
              hint="Short and unique, e.g. L1 or Band A."
              required
              error={errors.name?.message}
            />
            <TextInput
              {...register('description')}
              label="Description"
              placeholder="e.g. New joiners in their first year"
              hint="What sets this grade apart."
              required
              error={errors.description?.message}
            />
          </div>
          <div className="core-form-footer">
            <Button variant="secondary" size="small" onClick={clearForm}>
              Clear
            </Button>
            <Button type="submit" size="small">
              Save grade
            </Button>
          </div>
        </form>
      </div>
      <ConfirmationDialog
        open={Boolean(deletingGrade)}
        title={`Delete ${deletingGrade?.name ?? 'grade'}?`}
        description="Are you sure? This grade will be removed from the preview only."
        confirmText="Yes, delete"
        confirmVariant="danger"
        onConfirm={confirmDelete}
        onCancel={() => setDeletingId(null)}
      />
    </section>
  );
}
