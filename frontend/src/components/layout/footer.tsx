import React from 'react';
import Link from 'next/link';
import { GraduationCap } from 'lucide-react';

export function Footer() {
  return (
    <footer className="bg-white border-t border-[var(--color-border)] mt-auto">
      <div className="mx-auto max-w-[1440px] px-4 lg:px-8 py-10">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
          <div className="col-span-2 md:col-span-1 space-y-3">
            <Link href="/" className="inline-flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-md bg-[var(--color-primary)] text-white">
                <GraduationCap className="h-4 w-4" />
              </span>
              <span className="text-base font-bold text-[var(--color-text)]">
                Educare<span className="text-[var(--color-primary)]">Us</span>
              </span>
            </Link>
            <p className="text-xs leading-relaxed text-[var(--color-text-secondary)] max-w-xs">
              Nationwide Indian education discovery, entrance examination,
              career guidance, and admission intelligence platform from Class 10
              onwards.
            </p>
          </div>

          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[var(--color-text)] mb-3">
              Education
            </p>
            <ul className="space-y-2 text-xs text-[var(--color-text-secondary)]">
              <li>
                <Link
                  href="/colleges"
                  className="hover:text-[var(--color-primary)]"
                >
                  Colleges
                </Link>
              </li>
              <li>
                <Link
                  href="/universities"
                  className="hover:text-[var(--color-primary)]"
                >
                  Universities
                </Link>
              </li>
              <li>
                <Link
                  href="/courses"
                  className="hover:text-[var(--color-primary)]"
                >
                  Courses
                </Link>
              </li>
              <li>
                <Link
                  href="/exams"
                  className="hover:text-[var(--color-primary)]"
                >
                  Exams
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[var(--color-text)] mb-3">
              Student Resources
            </p>
            <ul className="space-y-2 text-xs text-[var(--color-text-secondary)]">
              <li>
                <Link
                  href="/pathways/after-10th"
                  className="hover:text-[var(--color-primary)]"
                >
                  After Class 10
                </Link>
              </li>
              <li>
                <Link
                  href="/pathways/after-12th"
                  className="hover:text-[var(--color-primary)]"
                >
                  After Class 12
                </Link>
              </li>
              <li>
                <Link
                  href="/pathways/after-graduation"
                  className="hover:text-[var(--color-primary)]"
                >
                  After Graduation
                </Link>
              </li>
              <li>
                <Link
                  href="/compare"
                  className="hover:text-[var(--color-primary)]"
                >
                  College Comparison
                </Link>
              </li>
              <li>
                <Link
                  href="/predictors"
                  className="hover:text-[var(--color-primary)]"
                >
                  Predictors
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[var(--color-text)] mb-3">
              Information
            </p>
            <ul className="space-y-2 text-xs text-[var(--color-text-secondary)]">
              <li>
                <Link
                  href="/about-us"
                  className="hover:text-[var(--color-primary)]"
                >
                  About Us
                </Link>
              </li>
              <li>
                <Link
                  href="/blogs"
                  className="hover:text-[var(--color-primary)]"
                >
                  Blogs
                </Link>
              </li>
              <li>
                <Link
                  href="/faqs"
                  className="hover:text-[var(--color-primary)]"
                >
                  FAQs
                </Link>
              </li>
              <li>
                <Link
                  href="/contact-us"
                  className="hover:text-[var(--color-primary)]"
                >
                  Contact Us
                </Link>
              </li>
              <li>
                <Link
                  href="/terms-and-conditions"
                  className="hover:text-[var(--color-primary)]"
                >
                  Terms &amp; Conditions
                </Link>
              </li>
              <li>
                <Link
                  href="/privacy-policy"
                  className="hover:text-[var(--color-primary)]"
                >
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link
                  href="/refund-cancellation-policy"
                  className="hover:text-[var(--color-primary)]"
                >
                  Refund &amp; Cancellation Policy
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-8 pt-6 border-t border-[var(--color-border)] flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[var(--color-text-secondary)]">
          <p>© 2026 EducareUs. All rights reserved.</p>
          <div className="flex items-center gap-4">
            <Link
              href="/privacy-policy"
              className="hover:text-[var(--color-primary)]"
            >
              Privacy
            </Link>
            <Link
              href="/terms-and-conditions"
              className="hover:text-[var(--color-primary)]"
            >
              Terms
            </Link>
            <Link
              href="/refund-cancellation-policy"
              className="hover:text-[var(--color-primary)]"
            >
              Refunds
            </Link>
            <Link
              href="/admin/login"
              className="hover:text-[var(--color-primary)]"
            >
              Admin Portal
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
