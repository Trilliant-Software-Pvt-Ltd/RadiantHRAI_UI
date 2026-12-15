import { env } from '@/config/env';
import { Button } from '@/shared/components/ui/Button';

export default function LoginPage() {
  return (
    <main className="login-page">
      <section className="login-card" aria-labelledby="login-heading">
        <p className="eyebrow">{env.appName}</p>
        <h1 id="login-heading">Sign in</h1>
        <p>
          Authentication is infrastructure-ready. Connect the approved RadiantHRAI login, Entra ID
          SSO, and MFA contracts before enabling a production sign-in flow.
        </p>
        <Button type="button" disabled>
          Authentication setup pending
        </Button>
      </section>
    </main>
  );
}
