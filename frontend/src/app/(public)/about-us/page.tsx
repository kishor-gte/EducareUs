'use client';

import React from 'react';
import { PublicCmsPageView } from '@/components/cms/public-cms-page-view';
import { Card } from '@/components/ui/card';

export default function AboutUsPage() {
  return (
    <PublicCmsPageView
      slug="about-us"
      fallbackTitle="About Us"
      extraContent={(sd) => {
        if (!sd) return null;
        const cards = [
          { title: 'Our Vision', value: sd.vision },
          { title: 'Our Mission', value: sd.mission },
          { title: 'Our Journey', value: sd.journey },
          { title: 'Core Values', value: sd.coreValues },
          { title: 'Services Offered', value: sd.servicesOffered },
          { title: 'Why Choose EducarrUs', value: sd.whyChooseUs },
        ].filter((c) => typeof c.value === 'string' && c.value.trim());

        if (cards.length === 0) return null;
        return (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {cards.map((c) => (
              <Card key={c.title} className="p-5 space-y-1.5">
                <h2 className="text-base font-bold text-slate-900">
                  {c.title}
                </h2>
                <p className="text-sm text-slate-600 leading-relaxed">
                  {String(c.value)}
                </p>
              </Card>
            ))}
          </div>
        );
      }}
    />
  );
}
