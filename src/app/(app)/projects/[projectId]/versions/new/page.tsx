import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/page-header";
import { VersionForm } from "@/components/version-form";
import { getProject, getVersion, listVersions } from "@/lib/data";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "New version" };

export default async function NewVersionPage({
  params,
  searchParams,
}: PageProps<"/projects/[projectId]/versions/new">) {
  const [{ projectId }, { base }] = await Promise.all([params, searchParams]);
  const user = await requireUser();
  const [project, versions, baseVersion] = await Promise.all([
    getProject(user.id, projectId),
    listVersions(user.id, projectId),
    typeof base === "string" ? getVersion(user.id, projectId, base) : null,
  ]);
  if (!project) notFound();

  return (
    <>
      <PageHeader
        title="New version"
        description="Saved content cannot be edited later, so comparisons stay reliable."
        back={{ href: `/projects/${project.id}`, label: project.name }}
      />
      <VersionForm
        projectId={project.id}
        versions={versions.map(({ id, name }) => ({
          id,
          name,
          isDefault: id === project.defaultVersionId,
        }))}
        baseId={baseVersion?.id}
        initialContent={baseVersion?.content}
      />
    </>
  );
}
