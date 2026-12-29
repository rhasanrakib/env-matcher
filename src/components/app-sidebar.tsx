"use client";

import { FileDiffIcon, FolderIcon, LayersIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { SignOutButton } from "@/components/sign-out-button";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarRail,
  useSidebar,
} from "@/components/ui/sidebar";

export function AppSidebar({
  email,
  groups,
}: {
  email: string;
  groups: { id: string; name: string }[];
}) {
  const pathname = usePathname();
  const { setOpenMobile } = useSidebar();
  // On phones the sidebar covers the page, so close it after a choice.
  const close = () => setOpenMobile(false);
  const current = (active: boolean) => (active ? "page" : undefined);

  const onProjects = pathname.startsWith("/projects");
  const onGroups = pathname === "/groups";

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              className="font-semibold"
              tooltip="Env Version Matcher"
              render={<Link href="/projects" onClick={close} />}
            >
              <FileDiffIcon />
              <span>Env Version Matcher</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        <nav aria-label="Main">
          <SidebarGroup>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton
                  tooltip="Projects"
                  isActive={onProjects}
                  render={
                    <Link
                      href="/projects"
                      onClick={close}
                      aria-current={current(onProjects)}
                    />
                  }
                >
                  <LayersIcon />
                  <span>Projects</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton
                  tooltip="Groups"
                  isActive={onGroups}
                  render={
                    <Link
                      href="/groups"
                      onClick={close}
                      aria-current={current(onGroups)}
                    />
                  }
                >
                  <FolderIcon />
                  <span>Groups</span>
                </SidebarMenuButton>
                {groups.length > 0 && (
                  <SidebarMenuSub>
                    {groups.map((group) => {
                      const active = pathname === `/groups/${group.id}`;
                      return (
                        <SidebarMenuSubItem key={group.id}>
                          <SidebarMenuSubButton
                            isActive={active}
                            render={
                              <Link
                                href={`/groups/${group.id}`}
                                onClick={close}
                                aria-current={current(active)}
                              />
                            }
                          >
                            <span>{group.name}</span>
                          </SidebarMenuSubButton>
                        </SidebarMenuSubItem>
                      );
                    })}
                  </SidebarMenuSub>
                )}
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroup>
        </nav>
      </SidebarContent>
      <SidebarFooter>
        <p
          title={email}
          className="truncate px-2 text-xs text-muted-foreground group-data-[collapsible=icon]:hidden"
        >
          {email}
        </p>
        <SidebarMenu>
          <SidebarMenuItem>
            <SignOutButton />
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}
