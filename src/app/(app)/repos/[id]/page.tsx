import { RepoDetail } from "@/components/repo-detail";

export default async function RepoDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return (
    <div className="mx-auto max-w-4xl">
      <RepoDetail repoId={id} />
    </div>
  );
}
