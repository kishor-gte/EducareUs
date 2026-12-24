import React from 'react';
import Image from 'next/image';
import Link from 'next/link';

export function HomeFooter() {
  return (
    <footer className="bg-[#0F172A] text-slate-300 border-t border-slate-800">
      <div className="w-full px-4 sm:px-6 lg:px-8 xl:px-10 2xl:px-14 py-12">
        <div className="grid grid-cols-2 md:grid-cols-6 gap-8">
          {/* Brand */}
          <div className="col-span-2 space-y-3">
            <Link href="/" className="inline-flex items-center">
              <Image
                src="/images/branding/educareus-logo-white.svg"
                alt="EducareUs — Discover · Compare · Get Guidance"
                width={190}
                height={43}
                className="h-10 w-auto"
              />
            </Link>
            <p className="text-xs leading-relaxed text-slate-400 max-w-xs">
              India&apos;s education discovery, career guidance, entrance examination,
              and admission counselling platform from Class 10 onwards.
            </p>
          </div>

          {/* Explore */}
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-white mb-3">
              Explore
            </p>
            <ul className="space-y-2 text-xs text-slate-400">
              <li><Link href="/colleges" className="hover:text-white transition-colors">Colleges</Link></li>
              <li><Link href="/universities" className="hover:text-white transition-colors">Universities</Link></li>
              <li><Link href="/courses" className="hover:text-white transition-colors">Courses</Link></li>
              <li><Link href="/exams" className="hover:text-white transition-colors">Exams</Link></li>
              <li><Link href="/streams" className="hover:text-white transition-colors">Study Streams</Link></li>
            </ul>
          </div>

          {/* Tools */}
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-white mb-3">
              Tools
            </p>
            <ul className="space-y-2 text-xs text-slate-400">
              <li><Link href="/compare" className="hover:text-white transition-colors">Compare Colleges</Link></li>
              <li><Link href="/predictors" className="hover:text-white transition-colors">College Predictor</Link></li>
              <li><Link href="/cutoffs" className="hover:text-white transition-colors">Cutoffs</Link></li>
              <li><Link href="/exam-calendar" className="hover:text-white transition-colors">Exam Calendar</Link></li>
            </ul>
          </div>

          {/* Counselling & Resources */}
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-white mb-3">
              Counselling
            </p>
            <ul className="space-y-2 text-xs text-slate-400">
              <li><Link href="/student/packages" className="hover:text-white transition-colors">Counselling Packages</Link></li>
              <li><Link href="/student/messages" className="hover:text-white transition-colors">Talk to a Counselor</Link></li>
              <li><Link href="/education-loan" className="hover:text-white transition-colors">Education Loan Info</Link></li>
              <li><Link href="/blogs" className="hover:text-white transition-colors">Blogs</Link></li>
              <li><Link href="/updates" className="hover:text-white transition-colors">Latest Updates</Link></li>
              <li><Link href="/faqs" className="hover:text-white transition-colors">FAQs</Link></li>
            </ul>
          </div>

          {/* Company & Legal */}
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-white mb-3">
              Company
            </p>
            <ul className="space-y-2 text-xs text-slate-400">
              <li><Link href="/about-us" className="hover:text-white transition-colors">About Us</Link></li>
              <li><Link href="/contact-us" className="hover:text-white transition-colors">Contact Us</Link></li>
              <li><Link href="/privacy-policy" className="hover:text-white transition-colors">Privacy Policy</Link></li>
              <li><Link href="/terms-and-conditions" className="hover:text-white transition-colors">Terms &amp; Conditions</Link></li>
              <li><Link href="/refund-cancellation-policy" className="hover:text-white transition-colors">Refund &amp; Cancellation</Link></li>
            </ul>
          </div>
        </div>

        <div className="mt-10 border-t border-slate-800 pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <p>&copy; 2026 EducareUs. All rights reserved.</p>
          <p>All-India Education Discovery &amp; Admission Intelligence</p>
        </div>
      </div>
    </footer>
  );
}
