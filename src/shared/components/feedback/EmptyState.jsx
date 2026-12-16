export function EmptyState({ title = 'No records', description }) {
  return (
    <div className="feedback-state" role="status">
      <strong>{title}</strong>
      {description ? <p>{description}</p> : null}
    </div>
  );
}
