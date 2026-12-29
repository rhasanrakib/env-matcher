"use client";

import { Button } from "@/components/ui/button";
import { useAction } from "@/hooks/use-action";
import { setDefaultVersion } from "@/lib/actions";

export function SetDefaultButton({
  projectId,
  version,
}: {
  projectId: string;
  version: { id: string; name: string };
}) {
  const { pending, run } = useAction();
  return (
    <Button
      variant="ghost"
      disabled={pending}
      aria-label={`Set ${version.name} as default`}
      onClick={() => run(() => setDefaultVersion(projectId, version.id))}
    >
      Set as default
    </Button>
  );
}
