import { Card } from '@/components/ui/card';

const FAQS = [
  {
    q: 'Who can register on EducareUs?',
    a: 'Students across India from Class 10 onwards can register using a valid 10-digit Indian mobile number and OTP verification.',
  },
  {
    q: 'Are college listings and exam dates verified?',
    a: 'Yes. EducareUs only displays institutional, course, and examination records backed by verified official datasets once ingested.',
  },
  {
    q: 'How is my personal and academic data protected?',
    a: 'Passwords use Argon2id hashing, sessions use HttpOnly refresh cookies with reuse detection, and consent history is explicitly tracked.',
  },
];

export default function FaqPage() {
  return (
    <div className="mx-auto max-w-[1000px] px-4 lg:px-8 py-10 space-y-5">
      <h1 className="text-2xl sm:text-[28px] font-bold text-[var(--color-text)]">
        Frequently Asked Questions
      </h1>
      <div className="space-y-3">
        {FAQS.map((item) => (
          <Card key={item.q} className="p-5 space-y-1.5">
            <h2 className="text-sm font-semibold text-[var(--color-text)]">
              {item.q}
            </h2>
            <p className="text-sm text-[var(--color-text-secondary)]">
              {item.a}
            </p>
          </Card>
        ))}
      </div>
    </div>
  );
}
