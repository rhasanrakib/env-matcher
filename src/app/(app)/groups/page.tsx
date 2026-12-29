import type { Metadata } from "next";
import { DeleteButton } from "@/components/delete-button";
import { GroupDialog } from "@/components/group-dialog";
import { ItemCard } from "@/components/item-card";
import { PageHeader } from "@/components/page-header";
import { deleteGroup } from "@/lib/actions";
import { listGroups, listProjectOptions } from "@/lib/data";
import { countLabel } from "@/lib/format";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "Groups" };

export default async function GroupsPage() {
  const user = await requireUser();
  const [groups, projects] = await Promise.all([
    listGroups(user.id),
    listProjectOptions(user.id),
  ]);

  return (
    <>
      <PageHeader title="Groups">
        <GroupDialog projects={projects} />
      </PageHeader>
      {groups.length === 0 ? (
        <p className="rounded-xl border border-dashed p-12 text-center text-sm text-muted-foreground">
          No groups yet. Create one to keep related projects together.
        </p>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {groups.map((group) => (
            <li key={group.id}>
              <ItemCard
                href={`/groups/${group.id}`}
                title={group.name}
                description={group.description}
                detail={countLabel(group.projectCount, "project")}
              >
                <GroupDialog group={group} projects={projects} />
                <DeleteButton
                  name={group.name}
                  description="Only the group will be deleted. Its projects and their env versions are kept."
                  action={deleteGroup.bind(null, group.id)}
                />
              </ItemCard>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
