import "server-only";
import { mongodbAdapter } from "@better-auth/mongo-adapter";
import { betterAuth } from "better-auth";
import { nextCookies } from "better-auth/next-js";
import { getDb } from "@/lib/db";
import { requireEnv } from "@/lib/env";
import { localOrigins } from "@/lib/origins";

function createAuth() {
  const baseURL = requireEnv("BETTER_AUTH_URL");
  return betterAuth({
    appName: "Env Version Matcher",
    baseURL,
    trustedOrigins: localOrigins(baseURL),
    secret: requireEnv("BETTER_AUTH_SECRET"),
    // No `client` here: passing it turns on transactions, which a standalone
    // MongoDB (as in docker-compose.yml) does not support.
    database: mongodbAdapter(getDb()),
    emailAndPassword: { enabled: true },
    plugins: [nextCookies()], // Must stay last.
  });
}

let auth: ReturnType<typeof createAuth> | undefined;

/** Created on first use, so `next build` needs no secrets or database. */
export function getAuth() {
  return (auth ??= createAuth());
}
