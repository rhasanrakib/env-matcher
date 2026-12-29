import { cookies } from "next/headers";
import { AppSidebar } from "@/components/app-sidebar";
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { TooltipProvider } from "@/components/ui/tooltip";
import { listGroups } from "@/lib/data";
import { requireUser } from "@/lib/session";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  const user = await requireUser();
  const [groups, cookieStore] = await Promise.all([
    listGroups(user.id),
    cookies(),
  ]);

  return (
    <TooltipProvider>
      {/* The sidebar saves its state in this cookie. */}
      <SidebarProvider
        defaultOpen={cookieStore.get("sidebar_state")?.value !== "false"}
      >
        <AppSidebar
          email={user.email}
          groups={groups.map(({ id, name }) => ({ id, name }))}
        />
        <SidebarInset className="min-w-0">
          <div className="flex h-12 items-center border-b px-3">
            <SidebarTrigger />
          </div>
          <div className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">
            {children}
          </div>
        </SidebarInset>
      </SidebarProvider>
    </TooltipProvider>
  );
}
