import type { Metadata } from "next";
import { DeleteButton } from "@/components/delete-button";
import { ItemCard } from "@/components/item-card";
import { PageHeader } from "@/components/page-header";
import { pageFromQuery, Pagination } from "@/components/pagination";
import { ProjectDialog } from "@/components/project-dialog";
import { projectsHref, TagFilter } from "@/components/tags";
import { deleteProject } from "@/lib/actions";
import { listProjects, listTags } from "@/lib/data";
import { countLabel } from "@/lib/format";
import { requireUser } from "@/lib/session";
import { normalizeTags } from "@/lib/tags";

export const metadata: Metadata = { title: "Projects" };

export default async function ProjectsPage({
  searchParams,
}: PageProps<"/projects">) {
  const query = await searchParams;
  const user = await requireUser();
  const selectedTags = normalizeTags([query.tag ?? []].flat());
  const [{ projects, total, page, pageCount }, knownTags] = await Promise.all([
    listProjects(user.id, {
      page: pageFromQuery(query.page),
      tags: selectedTags,
    }),
    listTags(user.id),
  ]);

  return (
    <>
      <PageHeader title="Projects">
        <ProjectDialog knownTags={knownTags} />
      </PageHeader>
      <TagFilter tags={knownTags} selected={selectedTags} />
      {projects.length === 0 ? (
        <p className="rounded-xl border border-dashed p-12 text-center text-sm text-muted-foreground">
          {selectedTags.length > 0
            ? "No projects have all of these tags."
            : "No projects yet. Create one to start saving env versions."}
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
                <ProjectDialog project={project} knownTags={knownTags} />
                <DeleteButton
                  name={project.name}
                  description="The project and all its env versions will be deleted. This cannot be undone."
                  action={deleteProject.bind(null, project.id)}
                />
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
        hrefFor={(target) => projectsHref({ page: target, tags: selectedTags })}
      />
    </>
  );
}
