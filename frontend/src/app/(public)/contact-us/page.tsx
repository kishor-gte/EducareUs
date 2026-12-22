'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import {
  CheckCircle2,
  ChevronRight,
  Clock,
  ExternalLink,
  Mail,
  MapPin,
  Phone,
  Send,
} from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { ApiClientError } from '@/lib/api-client';
import { cmsPublicService } from '@/services/cms.service';

export default function ContactUsPage() {
  const pageQuery = useQuery({
    queryKey: ['public-cms-page', 'contact-us'],
    queryFn: () => cmsPublicService.getPage('contact-us'),
    retry: false,
  });

  // BUG-053: apply published SEO title & description to HTML <head>
  useEffect(() => {
    const p = pageQuery.data;
    if (!p) return;
    const nextTitle = p.seoTitle || p.title || 'Contact Us';
    document.title = nextTitle;
    if (p.seoDescription) {
      let meta = document.querySelector<HTMLMetaElement>(
        'meta[name="description"]',
      );
      if (!meta) {
        meta = document.createElement('meta');
        meta.name = 'description';
        document.head.appendChild(meta);
      }
      meta.content = p.seoDescription;
    }
  }, [pageQuery.data]);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [mobileNumber, setMobileNumber] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [website, setWebsite] = useState(''); // Honeypot
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (fullName.trim().length < 2) {
      toast.error('Please enter your full name.');
      return;
    }
    if (!email.includes('@')) {
      toast.error('Please enter a valid email address.');
      return;
    }
    if (mobileNumber.trim().length < 8) {
      toast.error('Please enter a valid mobile number.');
      return;
    }
    if (subject.trim().length < 3) {
      toast.error('Please enter a subject.');
      return;
    }
    if (message.trim().length < 10) {
      toast.error('Message must be at least 10 characters.');
      return;
    }

    setSubmitting(true);
    try {
      await cmsPublicService.submitContactEnquiry({
        fullName: fullName.trim(),
        email: email.trim(),
        mobileNumber: mobileNumber.trim(),
        subject: subject.trim(),
        message: message.trim(),
        website: website || undefined,
      });
      setSubmitted(true);
      setFullName('');
      setEmail('');
      setMobileNumber('');
      setSubject('');
      setMessage('');
      toast.success('Your enquiry has been submitted.');
    } catch (err) {
      toast.error(
        err instanceof ApiClientError
          ? err.message
          : 'Unable to submit enquiry. Please try again later.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const page = pageQuery.data;
  const sd = (page?.structuredData ?? {}) as Record<string, string>;

  return (
    <div className="edu-enhanced edu-page-enter min-h-screen bg-slate-50/60 pb-16">
      <div className="edu-hero-band">
        <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
          <nav
            aria-label="Breadcrumb"
            className="mb-3 flex items-center gap-1.5 text-xs text-slate-500"
          >
            <Link href="/" className="hover:text-indigo-600">
              Home
            </Link>
            <ChevronRight className="h-3.5 w-3.5" />
            <span className="font-medium text-slate-800">
              {page?.title || 'Contact Us'}
            </span>
          </nav>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            {page?.heading || page?.title || 'Contact Us'}
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-600">
            Reach out to our team for admissions, counselling, or platform
            support.
          </p>
        </div>
      </div>

      <div className="mx-auto mt-6 grid max-w-6xl grid-cols-1 gap-6 px-4 sm:px-6 lg:grid-cols-3 lg:px-8">
        <div className="space-y-4">
          {pageQuery.isLoading ? (
            <Card className="space-y-3 p-6 animate-pulse">
              <div className="h-5 w-40 rounded bg-slate-200" />
              <div className="h-4 w-full rounded bg-slate-100" />
              <div className="h-4 w-3/4 rounded bg-slate-100" />
              <div className="h-4 w-2/3 rounded bg-slate-100" />
            </Card>
          ) : pageQuery.isError &&
            !(
              pageQuery.error instanceof ApiClientError &&
              pageQuery.error.statusCode === 404
            ) ? (
            <Card className="border-rose-200 bg-rose-50 p-6 text-sm text-rose-700">
              Unable to load contact details right now. Please try again later.
            </Card>
          ) : page ? (
            <Card className="space-y-4 p-6">
              <h2 className="text-base font-bold text-slate-900">
                {sd.organizationName || 'EducareUs Support'}
              </h2>
              <div className="space-y-3 text-sm text-slate-600">
                {sd.supportEmail && (
                  <p className="flex items-start gap-2.5">
                    <Mail className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" />
                    <a
                      href={`mailto:${sd.supportEmail}`}
                      className="text-indigo-600 hover:underline"
                    >
                      {sd.supportEmail}
                    </a>
                  </p>
                )}
                {sd.contactNumber && (
                  <p className="flex items-start gap-2.5">
                    <Phone className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" />
                    <span>
                      {sd.contactNumber}
                      {sd.alternateContactNumber
                        ? ` / ${sd.alternateContactNumber}`
                        : ''}
                    </span>
                  </p>
                )}
                {sd.officeAddress && (
                  <p className="flex items-start gap-2.5">
                    <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" />
                    <span>{sd.officeAddress}</span>
                  </p>
                )}
                {sd.workingHours && (
                  <p className="flex items-start gap-2.5">
                    <Clock className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" />
                    <span>{sd.workingHours}</span>
                  </p>
                )}
                {sd.googleMapsUrl && (
                  <a
                    href={sd.googleMapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:underline"
                  >
                    View on Google Maps <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
                {((sd.socialLinkedIn && /^https?:\/\//i.test(sd.socialLinkedIn)) ||
                  (sd.socialInstagram && /^https?:\/\//i.test(sd.socialInstagram))) && (
                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    {sd.socialLinkedIn &&
                      /^https?:\/\//i.test(sd.socialLinkedIn) && (
                        <a
                          href={sd.socialLinkedIn}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-indigo-600 hover:bg-indigo-50"
                        >
                          LinkedIn <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                    {sd.socialInstagram &&
                      /^https?:\/\//i.test(sd.socialInstagram) && (
                        <a
                          href={sd.socialInstagram}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-indigo-600 hover:bg-indigo-50"
                        >
                          Instagram / X <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                  </div>
                )}
              </div>
              {page.contentHtml && (
                <div
                  className="prose prose-sm max-w-none border-t border-slate-100 pt-3 text-slate-600"
                  dangerouslySetInnerHTML={{ __html: page.contentHtml }}
                />
              )}
            </Card>
          ) : (
            <Card className="p-6 text-sm text-slate-500">
              Contact details have not been published yet. You can still send us
              a message using the form.
            </Card>
          )}
        </div>

        <div className="lg:col-span-2">
          <Card className="p-6 sm:p-8">
            <h2 className="text-lg font-bold text-slate-900">
              Send an Enquiry
            </h2>
            {submitted ? (
              <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-6 text-center space-y-2">
                <CheckCircle2 className="mx-auto h-8 w-8 text-emerald-600" />
                <p className="text-base font-bold text-emerald-900">
                  Thank you for contacting us!
                </p>
                <p className="text-sm text-emerald-700">
                  Your message has been received and our team will respond
                  shortly.
                </p>
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={() => setSubmitted(false)}
                >
                  Send Another Message
                </Button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="mt-4 space-y-4">
                <div className="hidden" aria-hidden="true">
                  <label htmlFor="website-honeypot">Website</label>
                  <input
                    id="website-honeypot"
                    type="text"
                    tabIndex={-1}
                    autoComplete="off"
                    value={website}
                    onChange={(e) => setWebsite(e.target.value)}
                  />
                </div>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <Input
                    label="Full Name *"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    required
                  />
                  <Input
                    label="Email Address *"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                  <Input
                    label="Mobile Number *"
                    value={mobileNumber}
                    onChange={(e) => setMobileNumber(e.target.value)}
                    required
                  />
                  <Input
                    label="Subject *"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Message *
                  </label>
                  <textarea
                    rows={5}
                    required
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="How can we help you?"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                  />
                </div>
                <div className="flex justify-end">
                  <Button type="submit" disabled={submitting}>
                    <Send className="mr-1.5 h-4 w-4" />
                    {submitting ? 'Submitting...' : 'Submit Enquiry'}
                  </Button>
                </div>
              </form>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
