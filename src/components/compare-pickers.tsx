"use client";

import { ArrowLeftRightIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { VersionSelect, type VersionOption } from "@/components/version-select";

export function ComparePickers({
  projectId,
  versions,
  from,
  to,
}: {
  projectId: string;
  versions: VersionOption[];
  from: string;
  to: string;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  // The choice lives in the URL, so a comparison can be bookmarked or reloaded.
  function compare(nextFrom: string, nextTo: string) {
    startTransition(() =>
      router.replace(
        `/projects/${projectId}/compare?from=${nextFrom}&to=${nextTo}`,
        { scroll: false },
      ),
    );
  }

  return (
    <div className="mb-6 grid items-end gap-3 sm:grid-cols-[1fr_auto_1fr]">
      <div className="grid min-w-0 gap-2">
        <Label htmlFor="from">From</Label>
        <VersionSelect
          id="from"
          versions={versions}
          value={from}
          disabled={pending}
          onChange={(id) => compare(id, to)}
        />
      </div>
      <Button
        variant="outline"
        size="icon"
        aria-label="Swap versions"
        disabled={pending}
        onClick={() => compare(to, from)}
      >
        <ArrowLeftRightIcon />
      </Button>
      <div className="grid min-w-0 gap-2">
        <Label htmlFor="to">To</Label>
        <VersionSelect
          id="to"
          versions={versions}
          value={to}
          disabled={pending}
          onChange={(id) => compare(from, id)}
        />
      </div>
    </div>
  );
}
