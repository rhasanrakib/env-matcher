import { LinkButton } from "@/components/link-button";
import { Badge } from "@/components/ui/badge";

/** Address of the project list for a page and a set of tags. */
export function projectsHref({
  page = 1,
  tags,
}: {
  page?: number;
  tags: string[];
}): `/projects${string}` {
  const query = new URLSearchParams(tags.map((tag) => ["tag", tag]));
  if (page > 1) query.set("page", String(page));
  return query.size > 0 ? `/projects?${query}` : "/projects";
}

export function TagList({ tags }: { tags: string[] }) {
  if (tags.length === 0) return null;
  return (
    <ul aria-label="Tags" className="mt-1 flex flex-wrap gap-1">
      {tags.map((tag) => (
        <li key={tag}>
          <Badge variant="secondary">{tag}</Badge>
        </li>
      ))}
    </ul>
  );
}

/** Links that add or remove a tag from the filter. Returns to page 1. */
export function TagFilter({
  tags,
  selected,
}: {
  tags: string[];
  selected: string[];
}) {
  // A chosen tag stays visible even after its last project is gone.
  const shown = [...new Set([...tags, ...selected])];
  if (shown.length === 0) return null;
  return (
    <nav
      aria-label="Filter by tag"
      className="mb-6 flex flex-wrap items-center gap-2"
    >
      <span className="text-sm text-muted-foreground">Tags</span>
      {shown.map((tag) => {
        const active = selected.includes(tag);
        const next = active
          ? selected.filter((other) => other !== tag)
          : [...selected, tag];
        return (
          <LinkButton
            key={tag}
            href={projectsHref({ tags: next })}
            variant={active ? "default" : "outline"}
            size="sm"
            aria-current={active ? "true" : undefined}
          >
            {tag}
          </LinkButton>
        );
      })}
      {selected.length > 0 && (
        <LinkButton href="/projects" variant="ghost" size="sm">
          Clear
        </LinkButton>
      )}
    </nav>
  );
}
