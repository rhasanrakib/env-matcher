const LOCAL_HOSTS = ["localhost", "127.0.0.1"];

/**
 * Browsers treat localhost and 127.0.0.1 as different sites, though both are
 * this machine. If the app runs on one, sign-in should work on the other too.
 * Any other address must match BETTER_AUTH_URL exactly.
 */
export function localOrigins(baseURL: string): string[] {
  const { protocol, hostname, port } = new URL(baseURL);
  if (!LOCAL_HOSTS.includes(hostname)) return [];
  return LOCAL_HOSTS.map(
    (host) => `${protocol}//${host}${port ? `:${port}` : ""}`,
  );
}
