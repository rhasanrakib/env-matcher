import "server-only";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { getAuth } from "@/lib/auth";

export const getUser = cache(async () => {
  // Read headers first: it tells Next.js to render on request, not at build
  // time, when the secrets that getAuth() needs are missing.
  const requestHeaders = await headers();
  const session = await getAuth().api.getSession({ headers: requestHeaders });
  return session?.user ?? null;
});

/** Call this in every page and server action that needs a signed-in user. */
export async function requireUser() {
  return (await getUser()) ?? redirect("/sign-in");
}
