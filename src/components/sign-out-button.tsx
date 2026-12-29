"use client";

import { LogOutIcon } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { SidebarMenuButton } from "@/components/ui/sidebar";
import { authClient } from "@/lib/auth-client";

export function SignOutButton() {
  const [pending, setPending] = useState(false);

  async function signOut() {
    setPending(true);
    const { error } = await authClient.signOut().catch(() => ({ error: true }));
    if (error) {
      setPending(false);
      toast.error("Could not sign out. Please try again.");
      return;
    }
    // A full reload, not a router push, so no env values stay in memory.
    window.location.reload();
  }

  return (
    <SidebarMenuButton tooltip="Sign out" onClick={signOut} disabled={pending}>
      <LogOutIcon />
      <span>Sign out</span>
    </SidebarMenuButton>
  );
}
