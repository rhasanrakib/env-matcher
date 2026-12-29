import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CopyButton } from "@/components/copy-button";
import { EnvTable } from "@/components/env-table";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { LinkButton } from "@/components/link-button";
import { getProject, getVersion } from "@/lib/data";
import { parseEnv } from "@/lib/env-diff";
import { countLabel, formatDateTime } from "@/lib/format";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "Version" };

export default async function VersionPage({
  params,
}: PageProps<"/projects/[projectId]/versions/[versionId]">) {
  const { projectId, versionId } = await params;
  const user = await requireUser();
  const [project, version] = await Promise.all([
    getProject(user.id, projectId),
    getVersion(user.id, projectId, versionId),
  ]);
  if (!project || !version) notFound();

  const details = [
    countLabel(version.keyCount, "key"),
    formatDateTime(version.createdAt),
    version.note,
  ];

  return (
    <>
      <PageHeader
        title={
          <span className="flex flex-wrap items-center gap-3">
            {version.name}
            {version.id === project.defaultVersionId && <Badge>Default</Badge>}
          </span>
        }
        description={details.filter(Boolean).join(" · ")}
        back={{ href: `/projects/${project.id}`, label: project.name }}
      >
        <CopyButton text={version.content} label="Copy the whole env file">
          Copy as .env
        </CopyButton>
        <LinkButton
          href={`/projects/${project.id}/versions/new?base=${version.id}`}
          variant="outline"
        >
          New version from this
        </LinkButton>
      </PageHeader>
      <EnvTable
        entries={Object.entries(parseEnv(version.content)).map(
          ([key, value]) => ({ key, value }),
        )}
      />
    </>
  );
}
