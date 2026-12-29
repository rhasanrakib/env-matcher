import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DeleteButton } from "@/components/delete-button";
import { PageHeader } from "@/components/page-header";
import { RenameVersionDialog } from "@/components/rename-version-dialog";
import { SetDefaultButton } from "@/components/set-default-button";
import { Badge } from "@/components/ui/badge";
import { LinkButton } from "@/components/link-button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { deleteVersion } from "@/lib/actions";
import { getProject, listVersions } from "@/lib/data";
import { formatDateTime } from "@/lib/format";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "Versions" };

export default async function ProjectPage({
  params,
}: PageProps<"/projects/[projectId]">) {
  const { projectId } = await params;
  const user = await requireUser();
  const [project, versions] = await Promise.all([
    getProject(user.id, projectId),
    listVersions(user.id, projectId),
  ]);
  if (!project) notFound();
  const base = `/projects/${project.id}`;

  return (
    <>
      <PageHeader
        title={project.name}
        description={project.description}
        tags={project.tags}
        back={{ href: "/projects", label: "Projects" }}
      >
        {versions.length > 1 && (
          <LinkButton href={`${base}/compare`} variant="outline">
            Compare versions
          </LinkButton>
        )}
        <LinkButton href={`${base}/versions/new`}>New version</LinkButton>
      </PageHeader>
      {versions.length === 0 ? (
        <p className="rounded-xl border border-dashed p-12 text-center text-sm text-muted-foreground">
          No versions yet. Add the first one by pasting or loading a .env file.
        </p>
      ) : (
        <div className="overflow-hidden rounded-xl border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Version</TableHead>
                <TableHead>Keys</TableHead>
                <TableHead>Created</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {versions.map((version) => {
                const isDefault = version.id === project.defaultVersionId;
                return (
                  <TableRow key={version.id}>
                    <TableCell className="max-w-80 whitespace-normal">
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          href={`${base}/versions/${version.id}`}
                          className="font-medium break-all underline-offset-4 hover:underline"
                        >
                          {version.name}
                        </Link>
                        {isDefault && <Badge>Default</Badge>}
                      </div>
                      {version.note && (
                        <p className="break-words text-muted-foreground">
                          {version.note}
                        </p>
                      )}
                    </TableCell>
                    <TableCell className="tabular-nums">
                      {version.keyCount}
                    </TableCell>
                    <TableCell>{formatDateTime(version.createdAt)}</TableCell>
                    <TableCell>
                      <div className="flex items-center justify-end gap-1">
                        {!isDefault && (
                          <>
                            {project.defaultVersionId && (
                              <LinkButton
                                href={`${base}/compare?from=${project.defaultVersionId}&to=${version.id}`}
                                aria-label={`Compare ${version.name} with default`}
                                variant="ghost"
                              >
                                Compare
                              </LinkButton>
                            )}
                            <SetDefaultButton
                              projectId={project.id}
                              version={version}
                            />
                          </>
                        )}
                        <RenameVersionDialog
                          projectId={project.id}
                          version={version}
                        />
                        <DeleteButton
                          name={version.name}
                          description={
                            isDefault && versions.length > 1
                              ? "This is the default version. The newest remaining version will become the default. This cannot be undone."
                              : "This version will be deleted. This cannot be undone."
                          }
                          action={deleteVersion.bind(
                            null,
                            project.id,
                            version.id,
                          )}
                        />
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}
    </>
  );
}
