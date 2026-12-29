"use client";

import { useState } from "react";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import type { ProjectOption } from "@/lib/data";

/** Checkboxes that submit every chosen project id under `name`. */
export function ProjectPicker({
  name,
  projects,
  groupId,
}: {
  name: string;
  projects: ProjectOption[];
  /** The group being edited. Its projects start out checked. */
  groupId?: string;
}) {
  const [selected, setSelected] = useState<ReadonlySet<string>>(
    () =>
      new Set(
        projects
          .filter(({ group }) => group && group.id === groupId)
          .map(({ id }) => id),
      ),
  );
  const [search, setSearch] = useState("");
  const query = search.trim().toLowerCase();
  const matches = (project: ProjectOption) =>
    project.name.toLowerCase().includes(query);

  function toggle(id: string, checked: boolean) {
    const next = new Set(selected);
    if (checked) next.add(id);
    else next.delete(id);
    setSelected(next);
  }

  return (
    <fieldset className="grid min-w-0 gap-2">
      <legend className="mb-2 text-sm font-medium">
        Projects{" "}
        <span className="font-normal text-muted-foreground">
          ({selected.size} selected)
        </span>
      </legend>
      {projects.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          You have no projects yet. You can add them to this group later.
        </p>
      ) : (
        <>
          <Input
            type="search"
            placeholder="Search projects"
            aria-label="Search projects"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            onKeyDown={(event) => {
              // Enter while searching should not save the form.
              if (event.key === "Enter") event.preventDefault();
            }}
          />
          <ul className="max-h-52 overflow-y-auto rounded-lg border p-1">
            {projects.map((project) => (
              // Hidden, not removed, so a chosen project is still submitted.
              <li key={project.id} hidden={!matches(project)}>
                <label className="flex items-center gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-muted">
                  <Checkbox
                    name={name}
                    value={project.id}
                    checked={selected.has(project.id)}
                    onCheckedChange={(checked) => toggle(project.id, checked)}
                  />
                  <span className="min-w-0 break-words">{project.name}</span>
                  {project.group && project.group.id !== groupId && (
                    <span className="ml-auto max-w-1/2 shrink-0 truncate text-xs text-muted-foreground">
                      {selected.has(project.id) ? "moves from" : "in"}{" "}
                      {project.group.name}
                    </span>
                  )}
                </label>
              </li>
            ))}
            {!projects.some(matches) && (
              <li className="px-2 py-1.5 text-sm text-muted-foreground">
                No projects match your search.
              </li>
            )}
          </ul>
          <p className="text-xs text-muted-foreground">
            A project can be in one group only. Choosing one from another group
            moves it here.
          </p>
        </>
      )}
    </fieldset>
  );
}
