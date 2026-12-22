import { redirect } from 'next/navigation';

export default function StudentSavedRedirectPage() {
  redirect('/student/shortlist');
}
