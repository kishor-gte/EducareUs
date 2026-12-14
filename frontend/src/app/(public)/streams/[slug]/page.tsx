import { PublicDirectoryTemplate } from '@/components/public/directory-template';

export default async function StreamDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const label = slug
    .split('-')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');

  return (
    <PublicDirectoryTemplate
      title={`${label} Stream`}
      description={`Explore qualifications, branches, specialisations, entrance examinations, and career pathways under ${label}.`}
      breadcrumb={label}
    />
  );
}
