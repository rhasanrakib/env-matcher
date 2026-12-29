"use client";

import { unstable_rethrow } from "next/navigation";
import { useTransition } from "react";
import { toast } from "sonner";
import type { ActionResult } from "@/lib/actions";

/** Runs a server action, shows its error as a toast, and tracks progress. */
export function useAction() {
  const [pending, startTransition] = useTransition();

  function run<T>(
    action: () => Promise<ActionResult<T>>,
    onSuccess?: (data: T) => void,
  ) {
    startTransition(async () => {
      try {
        const result = await action();
        if (result.ok) onSuccess?.(result.data);
        else toast.error(result.error);
      } catch (error) {
        unstable_rethrow(error); // Redirects, such as an expired session.
        toast.error("Could not reach the server. Please try again.");
      }
    });
  }

  return { pending, run };
}
