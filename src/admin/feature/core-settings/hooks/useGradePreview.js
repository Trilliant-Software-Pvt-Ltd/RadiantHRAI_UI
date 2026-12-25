import { createContext, useContext, useState } from 'react';
import { useStore } from 'zustand';
import { createStore } from 'zustand/vanilla';
import { designationGroups } from '@/admin/feature/core-settings/data/coreSettingsData';

export const GradePreviewContext = createContext(null);

export function createGradePreviewStore() {
  let nextId = 1;
  return createStore((set) => ({
    grades: designationGroups.map((group) => ({
      id: group.level,
      name: `${group.level} · ${group.name}`,
      description: group.description,
      designationCount: group.titles.length,
    })),
    saveGrade: (id, values) =>
      set((state) => ({
        grades: id
          ? state.grades.map((grade) => (grade.id === id ? { ...grade, ...values } : grade))
          : [...state.grades, { id: `preview-grade-${nextId++}`, ...values, designationCount: 0 }],
      })),
    deleteGrade: (id) =>
      set((state) => ({
        grades: state.grades.filter((grade) => grade.id !== id || grade.designationCount > 0),
      })),
  }));
}

export function useGradePreview() {
  const sharedStore = useContext(GradePreviewContext);
  const [localStore] = useState(createGradePreviewStore);
  return useStore(sharedStore || localStore);
}

export function hasDuplicateGradeName(grades, editingId, name) {
  return grades.some(
    (grade) => grade.id !== editingId && grade.name.toLowerCase() === name.toLowerCase(),
  );
}
