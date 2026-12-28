import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { gradeSchema } from '@/admin/validations/core-settings/schemas';
import { TextInput } from '@/shared/components/forms/TextInput';
import { DataTable } from '@/shared/components/tables/DataTable';
import { Button } from '@/shared/components/ui/Button';
import { StatusChip } from '@/shared/components/ui/StatusChip';
import { useToast } from '@/shared/components/feedback/ToastContext';
import { hasDuplicateGradeName } from '@/admin/feature/core-settings/hooks/useGradePreview';

const emptyGrade = { name: '', description: '' };

export function GradesSection({ grades, onSave }) {
  const [editingId, setEditingId] = useState(null);
  const { showToast } = useToast();
  const {
    register,
    handleSubmit,
    reset,
    setError,
    setFocus,
    formState: { errors },
  } = useForm({ resolver: zodResolver(gradeSchema), defaultValues: emptyGrade });

  const clearForm = () => {
    setEditingId(null);
    reset(emptyGrade);
  };

  const saveGrade = handleSubmit((values) => {
    if (hasDuplicateGradeName(grades, editingId, values.name)) {
      setError(
        'name',
        { message: 'A grade with this name already exists.' },
        { shouldFocus: true },
      );
      return;
    }

    onSave(editingId, values);
    showToast({
      type: 'information',
      title: editingId ? 'Grade preview updated' : 'Grade added to preview',
      description: 'Changes are temporary and are not saved to the server.',
    });
    clearForm();
  });

  const columns = [
    { key: 'name', header: 'Grade name', accessor: 'name' },
    { key: 'description', header: 'Description', accessor: 'description' },
    {
      key: 'designations',
      header: 'Designations',
      render: (grade) =>
        `${grade.designationCount} ${grade.designationCount === 1 ? 'designation' : 'designations'}`,
    },
    {
      key: 'edit',
      header: '',
      render: (grade) => (
        <Button
          variant="text"
          size="small"
          aria-label={`Edit grade ${grade.name}`}
          onClick={() => {
            setEditingId(grade.id);
            reset({ name: grade.name, description: grade.description });
            setFocus('name');
          }}
        >
          Edit
        </Button>
      ),
    },
  ];

  // return (
  //   <section className="core-panel core-grades">
  //     <header className="core-panel__header">
  //       <div>
  //         <h2>Grades</h2>
  //         <p>Levels that designations are grouped under. Changes are temporary preview only.</p>
  //       </div>
  //       <StatusChip>{grades.length} grades</StatusChip>
  //     </header>
  //     <div className="core-grades__content">
  //       <DataTable columns={columns} rows={grades} rowKey="id" caption="Preview grades" />
  //       <form className="core-grades__form" onSubmit={saveGrade} noValidate>
  //         <h3>{editingId ? 'Edit grade' : 'Add grade'}</h3>
  //         <div className="core-grades__fields">
  //           <TextInput
  //             {...register('name')}
  //             label="Grade name"
  //             placeholder="e.g. L1 · Trainee"
  //             hint="Short and unique, e.g. L1 or Band A."
  //             required
  //             error={errors.name?.message}
  //           />
  //           <TextInput
  //             {...register('description')}
  //             label="Description"
  //             placeholder="e.g. New joiners in their first year"
  //             hint="What sets this grade apart."
  //             required
  //             error={errors.description?.message}
  //           />
  //         </div>
  //         <div className="core-form-footer">
  //           <Button variant="secondary" size="small" onClick={clearForm}>
  //             Clear
  //           </Button>
  //           <Button type="submit" size="small">
  //             Save grade
  //           </Button>
  //         </div>
  //       </form>
  //     </div>
  //   </section>
  // );
}
