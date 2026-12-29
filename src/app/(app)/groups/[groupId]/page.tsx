import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { GroupDialog } from "@/components/group-dialog";
import { ItemCard } from "@/components/item-card";
import { PageHeader } from "@/components/page-header";
import { pageFromQuery, Pagination } from "@/components/pagination";
import { RemoveFromGroupButton } from "@/components/remove-from-group-button";
import { Button } from "@/components/ui/button";
import { getGroup, listProjectOptions, listProjects } from "@/lib/data";
import { countLabel } from "@/lib/format";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "Group" };

export default async function GroupPage({
  params,
  searchParams,
}: PageProps<"/groups/[groupId]">) {
  const [{ groupId }, query] = await Promise.all([params, searchParams]);
  const user = await requireUser();
  const group = await getGroup(user.id, groupId);
  if (!group) notFound();

  const [{ projects, total, page, pageCount }, allProjects] = await Promise.all(
    [
      listProjects(user.id, {
        page: pageFromQuery(query.page),
        groupId: group.id,
      }),
      listProjectOptions(user.id),
    ],
  );

  return (
    <>
      <PageHeader
        title={group.name}
        description={group.description}
        back={{ href: "/groups", label: "Groups" }}
      >
        <GroupDialog
          group={group}
          projects={allProjects}
          trigger={<Button>Edit group</Button>}
        />
      </PageHeader>
      {projects.length === 0 ? (
        <p className="rounded-xl border border-dashed p-12 text-center text-sm text-muted-foreground">
          No projects in this group yet. Use “Edit group” to add some.
        </p>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {projects.map((project) => (
            <li key={project.id}>
              <ItemCard
                href={`/projects/${project.id}`}
                title={project.name}
                description={project.description}
                detail={countLabel(project.versionCount, "version")}
                tags={project.tags}
              >
                <RemoveFromGroupButton groupId={group.id} project={project} />
              </ItemCard>
            </li>
          ))}
        </ul>
      )}
      <Pagination
        page={page}
        pageCount={pageCount}
        total={total}
        noun="project"
        hrefFor={(target) => `/groups/${group.id}?page=${target}`}
      />
    </>
  );
}
