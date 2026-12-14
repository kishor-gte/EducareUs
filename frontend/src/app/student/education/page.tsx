import { redirect } from 'next/navigation';

export default function StudentEducationRedirectPage() {
  redirect('/student/profile?step=4');
}
