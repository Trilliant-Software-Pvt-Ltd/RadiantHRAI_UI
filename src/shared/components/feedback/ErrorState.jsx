export function ErrorState({ message = 'Unable to load this information.' }) {
  return (
    <div className="feedback-state feedback-state--error" role="alert">
      {message}
    </div>
  );
}
