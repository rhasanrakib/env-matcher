import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { TagList } from "@/components/tags";
import { Card, CardContent } from "@/components/ui/card";

/** A clickable card for a project or group. `children` are its buttons. */
export function ItemCard({
  href,
  title,
  description,
  detail,
  tags = [],
  children,
}: {
  href: ComponentProps<typeof Link>["href"];
  title: string;
  description: string;
  detail: string;
  tags?: string[];
  children: ReactNode;
}) {
  return (
    <Card className="relative h-full hover:bg-muted/40">
      <CardContent className="flex h-full items-start gap-2">
        <div className="grid min-w-0 flex-1 gap-1">
          <h2 className="font-medium break-words">
            {/* The link covers the card; the buttons sit above it. */}
            <Link href={href} className="after:absolute after:inset-0">
              {title}
            </Link>
          </h2>
          {description && (
            <p className="line-clamp-2 text-sm break-words text-muted-foreground">
              {description}
            </p>
          )}
          <p className="text-sm text-muted-foreground">{detail}</p>
          <TagList tags={tags} />
        </div>
        <div className="relative z-10 flex">{children}</div>
      </CardContent>
    </Card>
  );
}
