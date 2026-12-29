"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { VersionSelect, type VersionOption } from "@/components/version-select";
import { useAction } from "@/hooks/use-action";
import { createVersion, getVersionContent } from "@/lib/actions";
import { MAX_ENV_BYTES } from "@/lib/limits";

export function VersionForm({
  projectId,
  versions,
  baseId = null,
  initialContent = "",
}: {
  projectId: string;
  versions: VersionOption[];
  baseId?: string | null;
  initialContent?: string;
}) {
  const router = useRouter();
  const fileInput = useRef<HTMLInputElement>(null);
  const [content, setContent] = useState(initialContent);
  const [startFrom, setStartFrom] = useState(baseId);
  const { pending, run } = useAction();

  const mayReplace = () =>
    !content.trim() || window.confirm("Replace the env text you have here?");

  function copyFrom(versionId: string) {
    if (!mayReplace()) return;
    run(
      () => getVersionContent(projectId, versionId),
      (text) => {
        setContent(text);
        setStartFrom(versionId);
      },
    );
  }

  async function loadFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = ""; // Lets the same file be chosen again.
    if (!file) return;
    if (file.size > MAX_ENV_BYTES) {
      toast.error("The env file can be at most 256 KB.");
      return;
    }
    if (!mayReplace()) return;
    setContent(await file.text());
    setStartFrom(null);
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    run(
      () =>
        createVersion(projectId, {
          name: String(form.get("name")),
          note: String(form.get("note")),
          content,
        }),
      () => router.push(`/projects/${projectId}`),
    );
  }

  return (
    <form onSubmit={submit} className="grid max-w-3xl gap-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <div className="grid content-start gap-2">
          <Label htmlFor="name">Version name (optional)</Label>
          <Input
            id="name"
            name="name"
            maxLength={80}
            autoComplete="off"
            aria-describedby="name-hint"
          />
          <p id="name-hint" className="text-xs text-muted-foreground">
            Leave blank to number it automatically: v1, v2, v3…
          </p>
        </div>
        <div className="grid content-start gap-2">
          <Label htmlFor="note">Note (optional)</Label>
          <Input id="note" name="note" maxLength={300} autoComplete="off" />
        </div>
      </div>
      {versions.length > 0 && (
        <div className="grid gap-2 sm:max-w-xs">
          <Label htmlFor="start-from">Start from an existing version</Label>
          <VersionSelect
            id="start-from"
            versions={versions}
            value={startFrom}
            disabled={pending}
            onChange={copyFrom}
          />
        </div>
      )}
      <div className="grid gap-2">
        <div className="flex items-end justify-between gap-4">
          <Label htmlFor="content">Env content</Label>
          <Button
            variant="outline"
            size="sm"
            onClick={() => fileInput.current?.click()}
          >
            Load .env file
          </Button>
          {/* No `accept`: browsers do not treat .env files as a known type. */}
          <input
            ref={fileInput}
            type="file"
            hidden
            aria-label="Env file"
            onChange={loadFile}
          />
        </div>
        <Textarea
          id="content"
          value={content}
          onChange={(event) => setContent(event.target.value)}
          placeholder={"DATABASE_URL=postgres://localhost/app\nPORT=3000"}
          className="h-96 resize-y font-mono text-sm [field-sizing:fixed]"
          spellCheck={false}
          autoCapitalize="off"
          autoCorrect="off"
          autoComplete="off"
          required
        />
      </div>
      <Button type="submit" size="lg" className="w-fit" disabled={pending}>
        Save version
      </Button>
    </form>
  );
}
