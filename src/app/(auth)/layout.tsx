import { redirect } from "next/navigation";
import { getUser } from "@/lib/session";

export default async function AuthLayout({ children }: LayoutProps<"/">) {
  if (await getUser()) redirect("/projects");
  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-6 px-4 py-12">
      <p className="text-center text-lg font-semibold">Env Version Matcher</p>
      {children}
    </main>
  );
}
