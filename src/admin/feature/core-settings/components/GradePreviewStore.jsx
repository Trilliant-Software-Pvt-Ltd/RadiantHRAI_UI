import { useState } from 'react';
import {
  GradePreviewContext,
  createGradePreviewStore,
} from '@/admin/feature/core-settings/hooks/useGradePreview';

export function GradePreviewProvider({ children }) {
  const [store] = useState(createGradePreviewStore);
  return <GradePreviewContext.Provider value={store}>{children}</GradePreviewContext.Provider>;
}
