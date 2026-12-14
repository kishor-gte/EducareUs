import Link from 'next/link';
import { Button } from '@/components/ui/button';

export default function NotFound() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-[var(--color-bg)] px-4 text-center">
      <p className="text-xs font-semibold uppercase tracking-wider text-[var(--color-primary)]">
        404 — Page Not Found
      </p>
      <h1 className="mt-2 text-2xl font-bold text-[var(--color-text)]">
        We could not find that page
      </h1>
      <p className="mt-1 text-sm text-[var(--color-text-secondary)] max-w-md">
        The requested route does not exist or has moved.
      </p>
      <Link href="/" className="mt-5">
        <Button>Return to Home</Button>
      </Link>
    </div>
  );
}
