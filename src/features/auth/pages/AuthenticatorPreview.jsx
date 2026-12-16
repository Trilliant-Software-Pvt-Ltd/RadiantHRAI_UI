import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';

import { TextInput } from '@/shared/components/forms/TextInput';
import { Button } from '@/shared/components/ui/Button';

const codeSchema = z.object({
  code: z.string().regex(/^\d{6}$/, 'Enter a 6-digit code.'),
});

export function AuthenticatorPreview({ loginId, onBack, onFinishDemo }) {
  const [notice, setNotice] = useState('');
  const [activeCodeIndex, setActiveCodeIndex] = useState(0);
  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    defaultValues: { code: onFinishDemo ? '123456' : '' },
    resolver: zodResolver(codeSchema),
  });
  const code = useWatch({ control, name: 'code' });

  const updateCodeSelection = (event) => {
    setActiveCodeIndex(Math.min(event.target.selectionStart ?? 0, 5));
  };

  const selectCodePosition = (event) => {
    const input = event.currentTarget;
    const bounds = input.getBoundingClientRect();
    const index = Math.max(
      0,
      Math.min(5, Math.floor(((event.clientX - bounds.left) / bounds.width) * 6)),
    );
    const position = Math.min(index, input.value.length);
    input.setSelectionRange(position, position);
    setActiveCodeIndex(Math.min(position, 5));
  };

  const previewVerification = () => {
    if (onFinishDemo) {
      onFinishDemo();
      return;
    }
    reset();
    setActiveCodeIndex(0);
    setNotice('Preview complete. The code was not verified and no access was granted.');
  };

  return (
    <div className="login-recovery">
      <h1 id="login-heading">
        {onFinishDemo ? 'Two-factor authentication (demo)' : 'Two-factor authentication'}
      </h1>
      <p className="login-panel__subtitle">
        {onFinishDemo
          ? 'Previewing an authenticator step for '
          : 'Enter the 6-digit code from Google Authenticator or Microsoft Authenticator for '}
        <strong>{loginId}</strong>.
      </p>
      {/* <p className="login-recovery__preview" role="note">
        {onFinishDemo
          ? 'You are already signed in with backend-validated credentials. 123456 is sample data only; this screen does not verify or enforce 2FA.'
          : '.....'}
      </p> */}
      <form
        className="login-form login-recovery__code-form"
        onSubmit={handleSubmit(previewVerification)}
        noValidate
      >
        <div className="login-recovery__code">
          <div className="login-recovery__slots" aria-hidden="true">
            {Array.from({ length: 6 }, (_, index) => (
              <span
                className={index === activeCodeIndex ? 'login-recovery__slot--active' : ''}
                key={index}
              >
                {code[index] || ''}
              </span>
            ))}
          </div>
          <TextInput
            {...register('code', {
              onChange: (event) => {
                setNotice('');
                updateCodeSelection(event);
              },
            })}
            label="Authenticator code"
            inputMode="numeric"
            autoComplete="off"
            maxLength={6}
            onClick={selectCodePosition}
            onSelect={updateCodeSelection}
            required
            error={errors.code?.message}
          />
        </div>
        <Button className="login-submit" type="submit">
          {onFinishDemo ? 'Continue to workspace' : 'Verify and continue'}
        </Button>
      </form>
      {notice ? (
        <p className="login-notice" role="status">
          {notice}
        </p>
      ) : null}
      {onBack ? (
        <p className="login-recovery__secondary">
          <button type="button" onClick={onBack}>
            Back to sign in
          </button>
        </p>
      ) : null}
    </div>
  );
}
