import { redirect } from 'next/navigation';

export default function StudentExaminationsRedirectPage() {
  redirect('/student/profile?step=5');
}
