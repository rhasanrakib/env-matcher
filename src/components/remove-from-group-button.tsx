"use client";

import { XIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAction } from "@/hooks/use-action";
import { removeProjectFromGroup } from "@/lib/actions";

export function RemoveFromGroupButton({
  groupId,
  project,
}: {
  groupId: string;
  project: { id: string; name: string };
}) {
  const { pending, run } = useAction();
  return (
    <Button
      variant="ghost"
      size="icon"
      title="Remove from group"
      aria-label={`Remove ${project.name} from group`}
      disabled={pending}
      onClick={() => run(() => removeProjectFromGroup(groupId, project.id))}
    >
      <XIcon />
    </Button>
  );
}
