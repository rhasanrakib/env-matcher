import type { ComponentProps } from "react";
import { LinkButton } from "@/components/link-button";
import { Button } from "@/components/ui/button";
import { countLabel } from "@/lib/format";

/** Reads ?page= from the address. Anything that is not a number is page 1. */
export function pageFromQuery(value: string | string[] | undefined): number {
  return Number.parseInt([value].flat()[0] ?? "", 10) || 1;
}

/** Previous and next links. Shows nothing when there is only one page. */
export function Pagination({
  page,
  pageCount,
  total,
  noun,
  hrefFor,
}: {
  page: number;
  pageCount: number;
  total: number;
  noun: string;
  hrefFor: (page: number) => ComponentProps<typeof LinkButton>["href"];
}) {
  if (pageCount <= 1) return null;

  const step = (label: string, target: number) =>
    target < 1 || target > pageCount ? (
      <Button variant="outline" disabled>
        {label}
      </Button>
    ) : (
      <LinkButton href={hrefFor(target)} variant="outline">
        {label}
      </LinkButton>
    );

  return (
    <nav
      aria-label="Pages"
      className="mt-6 flex flex-wrap items-center justify-between gap-4"
    >
      <p className="text-sm text-muted-foreground tabular-nums">
        Page {page} of {pageCount} · {countLabel(total, noun)}
      </p>
      <div className="flex gap-2">
        {step("Previous", page - 1)}
        {step("Next", page + 1)}
      </div>
    </nav>
  );
}
