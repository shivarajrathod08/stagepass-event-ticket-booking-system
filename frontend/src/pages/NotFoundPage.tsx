import { Link } from 'react-router-dom';

export function NotFoundPage() {
  return (
    <div className="max-w-xl mx-auto px-4 py-20 text-center">
      <p className="text-xs font-bold uppercase tracking-widest text-primary">
        404
      </p>
      <h1 className="mt-2 font-headline text-3xl font-extrabold text-on-surface">
        Page Not Found
      </h1>
      <p className="mt-2 text-sm text-on-surface-variant">
        The page you requested does not exist on StagePass.
      </p>
      <Link
        to="/"
        className="mt-6 inline-flex px-5 py-2.5 rounded-lg bg-primary-container text-on-primary text-sm font-semibold hover:bg-primary transition-colors"
      >
        Discover Events
      </Link>
    </div>
  );
}
