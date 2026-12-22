import { Skeleton } from '@/components/ui/states';

export default function CounselorLoading() {
  return (
    <div className="space-y-4 p-2">
      <Skeleton className="h-10 w-64" />
      <Skeleton className="h-40 w-full" />
    </div>
  );
}
