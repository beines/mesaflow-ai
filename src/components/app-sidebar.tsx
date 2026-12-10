import { useEffect, useState } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import {
  Bot,
  CalendarClock,
  LayoutDashboard,
  Shield,
  SlidersHorizontal,
  Utensils,
} from "lucide-react";

import { BrandMark } from "@/components/brand-mark";
import { supabase } from "@/integrations/supabase/client";
import { isPlatformAdminEmail } from "@/lib/platform-admin";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";

const modules = [
  { title: "Dashboard", to: "/", icon: LayoutDashboard },
  { title: "Mesas", to: "/mesas", icon: Utensils },
  { title: "Reservas e filas", to: "/reservas", icon: CalendarClock },
  { title: "Simulador", to: "/simulacoes", icon: SlidersHorizontal },
] as const;

// Modules not built yet: shown as plain text, never as a link or button.
const upcoming = [
  { title: "Copiloto de IA", icon: Bot },
];

export function AppSidebar() {
  const pathname = useRouterState({ select: (router) => router.location.pathname });
  const { setOpenMobile } = useSidebar();
  const [isPlatformAdmin, setIsPlatformAdmin] = useState(false);

  useEffect(() => {
    let active = true;
    void supabase.auth.getUser().then(({ data }) => {
      if (active) setIsPlatformAdmin(isPlatformAdminEmail(data.user?.email));
    });
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setIsPlatformAdmin(isPlatformAdminEmail(session?.user.email));
    });
    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <div className="flex items-center gap-2.5 px-1 py-1.5">
          <BrandMark />
          <div className="min-w-0 group-data-[collapsible=icon]:hidden">
            <p className="truncate font-display text-base leading-tight font-semibold">MesaFlow AI</p>
            <p className="truncate text-xs text-sidebar-foreground/60">Inteligência operacional</p>
          </div>
        </div>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Operação</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {modules.map((item) => (
                <SidebarMenuItem key={item.to}>
                  <SidebarMenuButton
                    asChild
                    isActive={pathname === item.to}
                    tooltip={item.title}
                    className="data-[active=true]:bg-sidebar-primary data-[active=true]:text-sidebar-primary-foreground"
                  >
                    <Link to={item.to} search={(prev) => prev['restaurant'] ? { restaurant: prev['restaurant'] } : {}} onClick={() => setOpenMobile(false)}>
                      <item.icon aria-hidden="true" />
                      <span>{item.title}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
              {isPlatformAdmin ? (
                <SidebarMenuItem>
                  <SidebarMenuButton
                    asChild
                    isActive={pathname === "/admin"}
                    tooltip="Gerenciar acessos"
                    className="data-[active=true]:bg-sidebar-primary data-[active=true]:text-sidebar-primary-foreground"
                  >
                    <Link to="/admin" onClick={() => setOpenMobile(false)}>
                      <Shield aria-hidden="true" />
                      <span>Gerenciar acessos</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ) : null}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup className="group-data-[collapsible=icon]:hidden">
          <SidebarGroupLabel>Próximas etapas</SidebarGroupLabel>
          <SidebarGroupContent>
            <ul className="flex flex-col gap-1">
              {upcoming.map((item) => (
                <li
                  key={item.title}
                  className="flex h-8 items-center gap-2 rounded-md px-2 text-sm text-sidebar-foreground/45"
                >
                  <item.icon className="size-4 shrink-0" aria-hidden="true" />
                  <span className="min-w-0 flex-1 truncate">{item.title}</span>
                  <span className="shrink-0 rounded-full border border-sidebar-border px-1.5 py-0.5 text-[0.6rem] tracking-wide uppercase">
                    Em breve
                  </span>
                </li>
              ))}
            </ul>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter>
        <p className="px-2 pb-1 text-xs leading-relaxed text-sidebar-foreground/55 group-data-[collapsible=icon]:hidden">
          Dados persistidos no Lovable Cloud.
        </p>
      </SidebarFooter>
    </Sidebar>
  );
}
