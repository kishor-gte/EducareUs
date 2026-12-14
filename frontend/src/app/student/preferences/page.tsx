import { redirect } from 'next/navigation';

export default function StudentPreferencesRedirectPage() {
  redirect('/student/profile?step=6');
}
