export function LoadingSpinner({ label = 'Loading' }) {
  return (
    <span className="loading-spinner" role="status">
      <span className="sr-only">{label}</span>
    </span>
  );
}
