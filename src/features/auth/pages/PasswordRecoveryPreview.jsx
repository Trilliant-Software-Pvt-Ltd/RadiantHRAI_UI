import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';

import { TextInput } from '@/shared/components/forms/TextInput';
import { Button } from '@/shared/components/ui/Button';

const emailSchema = z.object({
  email: z.string().trim().email('Enter a valid work email.'),
});

export function PasswordRecoveryPreview({ initialEmail, onBack }) {
  const [email, setEmail] = useState('');
  const emailForm = useForm({
    defaultValues: { email: initialEmail },
    resolver: zodResolver(emailSchema),
  });

  return (
    <div className="login-recovery">
      {!email ? (
        <>
          <button className="login-recovery__back" type="button" onClick={onBack}>
            ‹ &nbsp;Back to sign in
          </button>
          <h1 id="login-heading">Reset your password</h1>
          <p className="login-panel__subtitle">
            Enter your work email to preview the password recovery flow.
          </p>
          <p className="login-recovery__preview" role="note">
            Preview only. No reset email will be sent.
          </p>
          <form
            className="login-form"
            onSubmit={emailForm.handleSubmit(({ email: nextEmail }) => setEmail(nextEmail))}
            noValidate
          >
            <TextInput
              {...emailForm.register('email')}
              label="Work email"
              type="email"
              required
              autoComplete="email"
              error={emailForm.formState.errors.email?.message}
            />
            <Button className="login-submit" type="submit">
              Send reset link
            </Button>
          </form>
        </>
      ) : (
        <>
          <div className="login-recovery__icon" aria-hidden="true">
            <svg viewBox="0 0 24 24">
              <path
                d="M3 9 6 4h12l3 5v10H3V9Zm0 1h5l2 3h4l2-3h5"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinejoin="round"
              />
            </svg>
          </div>
          <h1 id="login-heading">Check your email</h1>
          <p className="login-panel__subtitle">
            Preview only: no email has been sent. A recovery message would be sent to{' '}
            <strong>{email}</strong>.
          </p>
          <Button className="login-submit" onClick={onBack}>
            Back to sign in
          </Button>
          <p className="login-recovery__secondary">
            <button type="button" onClick={() => setEmail('')}>
              Change email
            </button>
          </p>
        </>
      )}
    </div>
  );
}
