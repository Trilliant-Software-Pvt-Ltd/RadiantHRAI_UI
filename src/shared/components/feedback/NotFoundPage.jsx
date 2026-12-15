import { Link } from 'react-router-dom';

export default function NotFoundPage() {
  return (
    <main className="status-page">
      <h1>Page not found</h1>
      <p>The requested screen does not exist.</p>
      <Link className="button" to="/">
        Return home
      </Link>
    </main>
  );
}
