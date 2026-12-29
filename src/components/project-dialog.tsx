"use client";

import { PencilIcon, PlusIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { TagInput } from "@/components/tag-input";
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
import { createProject, updateProject } from "@/lib/actions";

/** Creates a project, or edits the one passed in. */
export function ProjectDialog({
  project,
  knownTags,
}: {
  project?: { id: string; name: string; description: string; tags: string[] };
  /** Suggested while typing a tag. */
  knownTags: string[];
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
      tags: form.getAll("tags").map(String),
    };
    if (project) {
      run(
        () => updateProject(project.id, input),
        () => setOpen(false),
      );
    } else {
      run(
        () => createProject(input),
        (id) => router.push(`/projects/${id}`),
      );
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {project ? (
        <DialogTrigger
          render={
            <Button
              variant="ghost"
              size="icon"
              aria-label={`Edit ${project.name}`}
            />
          }
        >
          <PencilIcon />
        </DialogTrigger>
      ) : (
        <DialogTrigger render={<Button />}>
          <PlusIcon /> New project
        </DialogTrigger>
      )}
      <DialogContent>
        <form onSubmit={submit} className="grid gap-4">
          <DialogHeader>
            <DialogTitle>
              {project ? "Edit project" : "New project"}
            </DialogTitle>
          </DialogHeader>
          <div className="grid gap-2">
            <Label htmlFor="project-name">Name</Label>
            <Input
              id="project-name"
              name="name"
              defaultValue={project?.name}
              maxLength={80}
              autoComplete="off"
              required
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="project-description">Description (optional)</Label>
            <Textarea
              id="project-description"
              name="description"
              defaultValue={project?.description}
              maxLength={300}
            />
          </div>
          <TagInput
            name="tags"
            defaultTags={project?.tags}
            knownTags={knownTags}
          />
          <DialogFooter>
            <Button type="submit" disabled={pending}>
              {project ? "Save" : "Create project"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
