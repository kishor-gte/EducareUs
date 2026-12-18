import Link from 'next/link';
import { ArrowLeft, Compass, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function NotFound() {
  return (
    <div className="edu-enhanced min-h-screen flex flex-col items-center justify-center bg-gradient-to-br from-[#F4F5FF] via-white to-indigo-50/70 px-4 py-12 text-center">
      <div className="edu-page-enter max-w-lg rounded-3xl border border-slate-200/90 bg-white/95 backdrop-blur-sm p-8 sm:p-10 shadow-xl space-y-5">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-indigo-700">
          404 — Page Not Found
        </span>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
          We could not find that page
        </h1>
        <p className="text-sm text-slate-600 leading-relaxed">
          The requested education record, pathway, or portal route does not exist
          or has moved. Explore verified directories below or return home.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
          <Link href="/">
            <Button>
              <ArrowLeft className="h-4 w-4" />
              Return to Home
            </Button>
          </Link>
          <Link href="/colleges">
            <Button variant="outline">
              <Search className="h-4 w-4" />
              Browse Colleges
            </Button>
          </Link>
          <Link href="/predictors">
            <Button variant="secondary">
              <Compass className="h-4 w-4" />
              AI Predictor
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
