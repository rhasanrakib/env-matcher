import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ComparePickers } from "@/components/compare-pickers";
import { DiffTable } from "@/components/diff-table";
import { LinkButton } from "@/components/link-button";
import { PageHeader } from "@/components/page-header";
import { getProject, getVersion, listVersions } from "@/lib/data";
import { diffEnv, parseEnv } from "@/lib/env-diff";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "Compare versions" };

export default async function ComparePage({
  params,
  searchParams,
}: PageProps<"/projects/[projectId]/compare">) {
  const [{ projectId }, query] = await Promise.all([params, searchParams]);
  const user = await requireUser();
  const [project, versions] = await Promise.all([
    getProject(user.id, projectId),
    listVersions(user.id, projectId),
  ]);
  if (!project) notFound();

  const header = (
    <PageHeader
      title="Compare versions"
      back={{ href: `/projects/${project.id}`, label: project.name }}
    />
  );
  if (versions.length < 2) {
    return (
      <>
        {header}
        <div className="grid justify-items-center gap-4 rounded-xl border border-dashed p-12 text-center text-sm text-muted-foreground">
          <p>You need at least two versions to compare.</p>
          <LinkButton href={`/projects/${project.id}/versions/new`}>
            New version
          </LinkButton>
        </div>
      </>
    );
  }

  // Without a valid choice in the URL: from the default to the newest other one.
  const find = (id: unknown) => versions.find((version) => version.id === id);
  const from =
    find(query.from) ?? find(project.defaultVersionId) ?? versions[0];
  const to =
    find(query.to) ?? versions.find((version) => version.id !== from.id)!;

  const [fromVersion, toVersion] = await Promise.all([
    getVersion(user.id, projectId, from.id),
    getVersion(user.id, projectId, to.id),
  ]);
  if (!fromVersion || !toVersion) notFound();

  return (
    <>
      {header}
      <ComparePickers
        projectId={project.id}
        versions={versions.map(({ id, name }) => ({
          id,
          name,
          isDefault: id === project.defaultVersionId,
        }))}
        from={from.id}
        to={to.id}
      />
      {/* The key hides revealed values again when the versions change. */}
      <DiffTable
        key={`${from.id}-${to.id}`}
        rows={diffEnv(
          parseEnv(fromVersion.content),
          parseEnv(toVersion.content),
        )}
        fromName={from.name}
        toName={to.name}
      />
    </>
  );
}
