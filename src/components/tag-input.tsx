"use client";

import { XIcon } from "lucide-react";
import { useId, useState, type KeyboardEvent } from "react";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { normalizeTags } from "@/lib/tags";

/**
 * Submits every tag under `name`. The text box shares that name, so a tag that
 * was typed but not yet added is saved too.
 */
export function TagInput({
  name,
  defaultTags = [],
  knownTags,
}: {
  name: string;
  defaultTags?: string[];
  knownTags: string[];
}) {
  const id = useId();
  const [tags, setTags] = useState(defaultTags);
  const [draft, setDraft] = useState("");

  function add(text: string) {
    setTags(normalizeTags([...tags, text]));
    setDraft("");
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    // Enter also confirms a word in some keyboards, such as Bangla ones.
    if (event.nativeEvent.isComposing) return;
    if (event.key === "Enter" && draft.trim()) {
      event.preventDefault();
      add(draft);
    } else if (event.key === "Backspace" && !draft) {
      setTags(tags.slice(0, -1));
    }
  }

  return (
    <div className="grid gap-2">
      <Label htmlFor={id}>Tags (optional)</Label>
      {tags.length > 0 && (
        <ul className="flex flex-wrap gap-1">
          {tags.map((tag) => (
            <li key={tag}>
              <input type="hidden" name={name} value={tag} />
              <Badge variant="secondary" className="pr-0.5">
                {tag}
                <button
                  type="button"
                  aria-label={`Remove tag ${tag}`}
                  onClick={() => setTags(tags.filter((other) => other !== tag))}
                  className="rounded-full p-0.5 outline-none hover:bg-foreground/10 focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <XIcon className="size-3" />
                </button>
              </Badge>
            </li>
          ))}
        </ul>
      )}
      <Input
        id={id}
        name={name}
        value={draft}
        onChange={(event) => {
          const text = event.target.value;
          if (text.includes(",")) add(text);
          else setDraft(text);
        }}
        onKeyDown={onKeyDown}
        list={`${id}-known`}
        autoComplete="off"
        aria-describedby={`${id}-hint`}
      />
      <datalist id={`${id}-known`}>
        {knownTags
          .filter((tag) => !tags.includes(tag))
          .map((tag) => (
            <option key={tag} value={tag} />
          ))}
      </datalist>
      <p id={`${id}-hint`} className="text-xs text-muted-foreground">
        Press Enter or type a comma after each tag.
      </p>
    </div>
  );
}
