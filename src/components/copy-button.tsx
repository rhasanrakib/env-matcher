"use client";

import { CopyIcon } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

export function CopyButton({
  text,
  label,
  children,
}: {
  text: string;
  /** Read by screen readers, for example "Copy value of PORT". */
  label: string;
  /** Visible text. Without it the button is an icon. */
  children?: string;
}) {
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      toast.success("Copied");
    } catch {
      toast.error("Could not copy. Your browser blocked clipboard access.");
    }
  }
  return (
    <Button
      variant={children ? "outline" : "ghost"}
      size={children ? "default" : "icon-sm"}
      aria-label={label}
      onClick={copy}
    >
      <CopyIcon /> {children}
    </Button>
  );
}
