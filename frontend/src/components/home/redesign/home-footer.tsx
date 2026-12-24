import React from 'react';
import Image from 'next/image';
import Link from 'next/link';

export function HomeFooter() {
  return (
    <footer className="relative overflow-hidden bg-[#102438] text-[#D5E1EC] border-t border-[#142F49]">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 right-8 h-72 w-72 opacity-15"
        style={{
          backgroundImage: 'radial-gradient(#E5B85C 1.5px, transparent 1.5px)',
          backgroundSize: '14px 14px',
          maskImage: 'radial-gradient(circle at center, black 45%, transparent 72%)',
        }}
      />
      <div className="relative w-full px-4 sm:px-6 lg:px-8 xl:px-10 2xl:px-14 py-14">
        <div className="grid grid-cols-2 md:grid-cols-6 gap-8">
          {/* Brand */}
          <div className="col-span-2 space-y-4">
            <Link href="/" className="inline-flex items-center">
              <Image
                src="/images/branding/educareus-logo-white.svg"
                alt="EducareUs — Discover · Compare · Get Guidance"
                width={190}
                height={43}
                className="h-10 w-auto"
              />
            </Link>
            <p className="text-xs leading-relaxed text-[#D5E1EC]/75 max-w-xs">
              India&apos;s education discovery, career guidance, entrance examination,
              and admission counselling platform from Class 10 onwards.
            </p>
          </div>

          {/* Explore */}
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#E5B85C] mb-3.5">
              Explore
            </p>
            <ul className="space-y-2.5 text-xs text-[#D5E1EC]/75">
              <li><Link href="/colleges" className="hover:text-[#E5B85C] transition-colors">Colleges</Link></li>
              <li><Link href="/universities" className="hover:text-[#E5B85C] transition-colors">Universities</Link></li>
              <li><Link href="/courses" className="hover:text-[#E5B85C] transition-colors">Courses</Link></li>
              <li><Link href="/exams" className="hover:text-[#E5B85C] transition-colors">Exams</Link></li>
              <li><Link href="/streams" className="hover:text-[#E5B85C] transition-colors">Study Streams</Link></li>
            </ul>
          </div>

          {/* Tools */}
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#E5B85C] mb-3.5">
              Tools
            </p>
            <ul className="space-y-2.5 text-xs text-[#D5E1EC]/75">
              <li><Link href="/compare" className="hover:text-[#E5B85C] transition-colors">Compare Colleges</Link></li>
              <li><Link href="/predictors" className="hover:text-[#E5B85C] transition-colors">College Predictor</Link></li>
              <li><Link href="/cutoffs" className="hover:text-[#E5B85C] transition-colors">Cutoffs</Link></li>
              <li><Link href="/exam-calendar" className="hover:text-[#E5B85C] transition-colors">Exam Calendar</Link></li>
            </ul>
          </div>

          {/* Counselling & Resources */}
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#E5B85C] mb-3.5">
              Counselling
            </p>

           

            <ul className="space-y-2.5 text-xs text-[#D5E1EC]/75">
              <li><Link href="/student/packages" className="hover:text-[#E5B85C] transition-colors">Counselling Packages</Link></li>
              <li><Link href="/student/messages" className="hover:text-[#E5B85C] transition-colors">Talk to a Counselor</Link></li>
                <li><Link href="/education-loan" className="hover:text-[#E5B85C] transition-colors">Blogs</Link></li>
              <li><Link href="/blogs" className="hover:text-[#E5B85C] transition-colors">Blogs</Link></li>
              <li><Link href="/updates" className="hover:text-[#E5B85C] transition-colors">Latest Updates</Link></li>
              <li><Link href="/faqs" className="hover:text-[#E5B85C] transition-colors">FAQs</Link></li>

            </ul>
          </div>

          {/* Company & Legal */}
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#E5B85C] mb-3.5">
              Company
            </p>
            <ul className="space-y-2.5 text-xs text-[#D5E1EC]/75">
              <li><Link href="/about-us" className="hover:text-[#E5B85C] transition-colors">About Us</Link></li>
              <li><Link href="/contact-us" className="hover:text-[#E5B85C] transition-colors">Contact Us</Link></li>
              <li><Link href="/privacy-policy" className="hover:text-[#E5B85C] transition-colors">Privacy Policy</Link></li>
              <li><Link href="/terms-and-conditions" className="hover:text-[#E5B85C] transition-colors">Terms &amp; Conditions</Link></li>
              <li><Link href="/refund-cancellation-policy" className="hover:text-[#E5B85C] transition-colors">Refund &amp; Cancellation</Link></li>
            </ul>
          </div>
        </div>

        <div className="mt-12 border-t border-[#142F49] pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#D5E1EC]/55">
          <p>&copy; 2026 EducareUs. All rights reserved.</p>
          <p>All-India Education Discovery &amp; Admission Intelligence</p>
        </div>
      </div>
    </footer>
  );
}
