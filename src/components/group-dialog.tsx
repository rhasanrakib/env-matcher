"use client";

import { PencilIcon, PlusIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent, type ReactElement } from "react";
import { ProjectPicker } from "@/components/project-picker";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useAction } from "@/hooks/use-action";
import { createGroup, updateGroup } from "@/lib/actions";
import type { Group, ProjectOption } from "@/lib/data";

/** Creates a group, or edits the one passed in. */
export function GroupDialog({
  group,
  projects,
  trigger,
}: {
  group?: Group;
  projects: ProjectOption[];
  /** Replaces the usual button that opens the dialog. */
  trigger?: ReactElement;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const { pending, run } = useAction();

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const input = {
      name: String(form.get("name")),
      description: String(form.get("description")),
      projectIds: form.getAll("projectIds").map(String),
    };
    if (group) {
      run(
        () => updateGroup(group.id, input),
        () => setOpen(false),
      );
    } else {
      run(
        () => createGroup(input),
        (id) => router.push(`/groups/${id}`),
      );
    }
  }

  const defaultTrigger = group ? (
    <Button variant="ghost" size="icon" aria-label={`Edit ${group.name}`}>
      <PencilIcon />
    </Button>
  ) : (
    <Button>
      <PlusIcon /> New group
    </Button>
  );

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={trigger ?? defaultTrigger} />
      <DialogContent>
        <form onSubmit={submit} className="grid min-w-0 gap-4">
          <DialogHeader>
            <DialogTitle>{group ? "Edit group" : "New group"}</DialogTitle>
          </DialogHeader>
          <div className="grid gap-2">
            <Label htmlFor="group-name">Name</Label>
            <Input
              id="group-name"
              name="name"
              defaultValue={group?.name}
              maxLength={80}
              autoComplete="off"
              required
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="group-description">Description (optional)</Label>
            <Textarea
              id="group-description"
              name="description"
              defaultValue={group?.description}
              maxLength={300}
            />
          </div>
          <ProjectPicker
            name="projectIds"
            projects={projects}
            groupId={group?.id}
          />
          <DialogFooter>
            <Button type="submit" disabled={pending}>
              {group ? "Save" : "Create group"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
