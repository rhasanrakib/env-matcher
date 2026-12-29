import Link from "next/link";
import type { ReactNode } from "react";
import { TagList } from "@/components/tags";

export function PageHeader({
  title,
  description,
  tags = [],
  back,
  children,
}: {
  title: ReactNode;
  description?: ReactNode;
  tags?: string[];
  back?: { href: string; label: string };
  children?: ReactNode;
}) {
  return (
    <div className="mb-6 grid gap-2">
      {back && (
        <Link
          href={back.href}
          className="w-fit text-sm text-muted-foreground hover:text-foreground"
        >
          ← {back.label}
        </Link>
      )}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="grid min-w-0 gap-1">
          <h1 className="text-2xl font-semibold tracking-tight break-words">
            {title}
          </h1>
          {description && (
            <p className="text-sm break-words text-muted-foreground">
              {description}
            </p>
          )}
          <TagList tags={tags} />
        </div>
        {children && <div className="flex flex-wrap gap-2">{children}</div>}
      </div>
    </div>
  );
}
