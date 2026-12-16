export function AICopilotButton({ children = 'AI Copilot', icon, className = '', ...props }) {
  return (
    <button className={`ai-copilot-button ${className}`.trim()} type="button" {...props}>
      <span className="ai-copilot-button__icon" aria-hidden="true">
        {icon || 'AI'}
      </span>
      <span>{children}</span>
    </button>
  );
}
