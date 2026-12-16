import { AppRoutes } from '@/app/router/AppRoutes';
import { ErrorBoundary } from '@/shared/components/feedback/ErrorBoundary';

export default function App() {
  return (
    <ErrorBoundary>
      <AppRoutes />
    </ErrorBoundary>
  );
}
