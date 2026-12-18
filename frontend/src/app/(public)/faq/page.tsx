import { redirect } from 'next/navigation';

export default function LegacyFaqRedirect() {
  redirect('/faqs');
}
