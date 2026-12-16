import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';

import { env } from '@/config/env';
import { TextInput } from '@/shared/components/forms/TextInput';
import { Button } from '@/shared/components/ui/Button';
import { ThemeToggle } from '@/shared/components/ui/ThemeToggle';
import { useLogin } from '@/features/auth/hooks/useLogin';

import './login-page.css';

// Login validation schema
const loginSchema = z.object({
  username: z.string().trim().min(1, 'Enter your username.'),
  password: z.string().min(1, 'Enter your password.'),
});

export default function LoginPage() {
  const navigate = useNavigate();
  const login = useLogin();

  const [passwordVisible, setPasswordVisible] = useState(false);
  const [notice, setNotice] = useState('');

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(loginSchema),
  });

  // Display message for unavailable functionality
  const showUnavailableMessage = () => {
    setNotice('Sign-in is not configured yet. Contact your administrator.');
  };

  const handleLogin = async (credentials) => {
    setNotice('');
    try {
      await login.mutateAsync(credentials);
      navigate('/core-settings/setup', { replace: true });
    } catch (error) {
      setNotice(error.message || 'Sign-in failed. Please try again.');
    } finally {
      login.reset();
    }
  };

  return (
    <main className="login-page">
      <ThemeToggle className="login-theme-toggle" />

      {/* LEFT SIDE VISUAL SECTION */}
      <section className="login-visual" aria-hidden="true">
        <div className="login-visual__scene">
          <div className="login-visual__glow login-visual__glow--mint" />

          <div className="login-visual__glow login-visual__glow--gold" />

          {/* Employee Profiles */}
          <div className="login-feature login-feature--employees">
            <span className="login-feature__icon login-feature__icon--blue">♙</span>

            <strong>
              Employee
              <br />
              Profiles
            </strong>
          </div>

          {/* Payroll */}
          <div className="login-feature login-feature--payroll">
            <span className="login-feature__icon login-feature__icon--green">₹</span>

            <strong>Payroll</strong>
          </div>

          {/* Attendance */}
          <div className="login-feature login-feature--attendance">
            <span className="login-feature__icon login-feature__icon--orange">✓</span>

            <strong>Attendance</strong>
          </div>

          {/* Security */}
          <div className="login-feature login-feature--security">
            <span className="login-feature__icon login-feature__icon--violet">◆</span>

            <strong>Security</strong>
          </div>

          {/* Phone Illustration */}
          <div className="login-phone">
            <div className="login-phone__notch" />

            <div className="login-phone__avatar">
              <span />
            </div>

            <div className="login-phone__line login-phone__line--wide" />

            <div className="login-phone__line" />

            <div className="login-phone__credential">
              <span />
              <span />
              <span />
              <span />
              <span />
              <span />
              <span />
            </div>

            <div className="login-phone__row">
              <i />
              <b />
              <b />
            </div>

            <div className="login-phone__row login-phone__row--lavender">
              <i />
              <b />
              <b />
            </div>

            <div className="login-phone__row login-phone__row--green">
              <i />
              <b />
              <b />
            </div>
          </div>

          {/* Person Illustration */}
          <div className="login-person">
            <span className="login-person__head" />

            <span className="login-person__body" />

            <span className="login-person__arm" />

            <span className="login-person__leg login-person__leg--left" />

            <span className="login-person__leg login-person__leg--right" />
          </div>

          {/* Left Plant */}
          <div className="login-plant login-plant--left">
            <i />
            <i />
            <i />
            <b />
          </div>

          {/* Right Plant */}
          <div className="login-plant login-plant--right">
            <i />
            <i />
            <b />
          </div>
        </div>
      </section>

      {/* RIGHT SIDE LOGIN SECTION */}
      <section className="login-panel" aria-labelledby="login-heading">
        <div className="login-panel__content">
          <h1 id="login-heading">Welcome!</h1>

          <p className="login-panel__subtitle">Sign in to your Account</p>

          {/* Login Form */}
          <form className="login-form" onSubmit={handleSubmit(handleLogin)} noValidate>
            {/* Username */}
            <div className="login-input">
              <span className="login-input__icon" aria-hidden="true">
                ♙
              </span>

              <TextInput
                {...register('username')}
                className="login-input__control"
                placeholder="Enter Username"
                autoComplete="username"
                aria-label="Username"
                error={errors.username?.message}
              />
            </div>

            {/* Password */}
            <div className="login-input">
              <span className="login-input__icon login-input__icon--lock" aria-hidden="true">
                ▣
              </span>

              <TextInput
                {...register('password')}
                className="login-input__control"
                type={passwordVisible ? 'text' : 'password'}
                placeholder="Enter Password"
                autoComplete="current-password"
                aria-label="Password"
                error={errors.password?.message}
              />

              {/* Show / Hide Password */}
              <button
                className="login-password-toggle"
                type="button"
                aria-label={passwordVisible ? 'Hide password' : 'Show password'}
                aria-pressed={passwordVisible}
                onClick={() => setPasswordVisible((visible) => !visible)}
              >
                ◉
              </button>
            </div>

            {/* Forgot Password */}
            <div className="login-form__help">
              <button type="button" onClick={showUnavailableMessage}>
                Forgot Password?
              </button>
            </div>

            {/* Sign In Button */}
            <Button className="login-submit" type="submit" loading={login.isPending}>
              SIGN IN
            </Button>
          </form>

          {/* Microsoft Sign In */}
          <button
            className="login-microsoft"
            type="button"
            disabled={!env.microsoftSsoEnabled}
            onClick={showUnavailableMessage}
          >
            <span className="microsoft-mark" aria-hidden="true">
              <i />
              <i />
              <i />
              <i />
            </span>
            Sign in with Microsoft
          </button>

          {!env.microsoftSsoEnabled ? (
            <p className="login-sso-note">Microsoft sign-in is not configured.</p>
          ) : null}

          {/* Mobile App Download */}
          <p className="login-download-label">DOWNLOAD OUR APP</p>

          <div className="login-store-badges" aria-label="Mobile app stores">
            <span className="login-store-badge">
              <b>▶</b>

              <span>
                GET IT ON
                <strong>Google Play</strong>
              </span>
            </span>

            <span className="login-store-badge">
              <b>●</b>

              <span>
                Download on the
                <strong>App Store</strong>
              </span>
            </span>
          </div>

          {/* Powered By */}
          <div className="login-powered">
            <span className="login-powered__mark" aria-hidden="true">
              R
            </span>

            <span>
              RadiantHR Powered By
              <br />
              Trilliant Software Pvt. Ltd
            </span>
          </div>

          {/* Notification Message */}
          {notice ? (
            <p className="login-notice" role="status">
              {notice}
            </p>
          ) : null}
        </div>
      </section>
    </main>
  );
}
