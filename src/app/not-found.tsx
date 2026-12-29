import { LinkButton } from "@/components/link-button";

export default function NotFound() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-4 px-4 py-24 text-center">
      <h1 className="text-xl font-semibold">Page not found</h1>
      <p className="text-sm text-muted-foreground">
        It may have been deleted, or it belongs to another account.
      </p>
      <LinkButton href="/projects" variant="outline">
        Go to projects
      </LinkButton>
    </main>
  );
}
