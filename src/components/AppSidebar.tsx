import { Link, useRouterState } from "@tanstack/react-router";
import {
  BookOpen,
  Compass,
  Gamepad2,
  Layers,
  Users,
  Drama,
  Scale,
  Heart,
  Mic,
  Palette,
  Cpu,
  ShieldAlert,
  Home,
  Play,
  Box,
} from "lucide-react";

import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarFooter,
} from "@/components/ui/sidebar";

const sections = [
  {
    label: "Übersicht",
    items: [
      { title: "Startseite", url: "/", icon: Home },
      { title: "Vision & Ziele", url: "/vision", icon: Compass },
      { title: "Ethische Leitlinien", url: "/ethik", icon: ShieldAlert },
      { title: "Prototyp spielen", url: "/spielen", icon: Play },
      { title: "Intro (30s)", url: "/intro", icon: Play },
      { title: "Story-Prototyp (alle Akte)", url: "/story-prolog", icon: Play },
      { title: "Kapitel (8 Kapitel)", url: "/kapitel", icon: BookOpen },
      { title: "Reflexionsmodus", url: "/reflexion", icon: BookOpen },
      { title: "Erinnerungsarchiv", url: "/erinnerungen", icon: BookOpen },
      { title: "Epilog & Abspann", url: "/epilog", icon: BookOpen },
      { title: "3D Vertical Slice", url: "/spielen3d", icon: Box },
      { title: "3D Akt II", url: "/spielen3d-akt2", icon: Box },
      { title: "3D Akt III", url: "/spielen3d-akt3", icon: Box },
      { title: "3D Akt IV", url: "/spielen3d-akt4", icon: Box },
      { title: "3D Akt V", url: "/spielen3d-akt5", icon: Box },
    ],
  },
  {
    label: "Game Design",
    items: [
      { title: "Spielkonzept", url: "/konzept", icon: Gamepad2 },
      { title: "Welt & Atmosphäre", url: "/welt", icon: Layers },
      { title: "Hauptfigur", url: "/figur", icon: Users },
      { title: "Mechaniken", url: "/mechaniken", icon: Scale },
      { title: "Emotionales Design", url: "/emotion", icon: Heart },
    ],
  },
  {
    label: "Narrativ",
    items: [
      { title: "Story-Struktur", url: "/story", icon: BookOpen },
      { title: "Szenen & Dialoge", url: "/szenen", icon: Drama },
      { title: "Nachkriegszeit & Interview", url: "/nachkrieg", icon: Mic },
    ],
  },
  {
    label: "Produktion",
    items: [
      { title: "UI & Spielführung", url: "/ui", icon: Palette },
      { title: "Technische Umsetzung", url: "/technik", icon: Cpu },
    ],
  },
];

export function AppSidebar() {
  const currentPath = useRouterState({ select: (s) => s.location.pathname });
  const isActive = (path: string) => currentPath === path;

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="px-3 py-4 border-b border-sidebar-border">
        <Link to="/" className="flex flex-col gap-0.5">
          <span className="font-serif text-lg leading-none">No Safe Ground</span>
          <span className="text-[10px] uppercase tracking-[0.25em] text-muted-foreground">
            Game Design Dokument
          </span>
        </Link>
      </SidebarHeader>
      <SidebarContent>
        {sections.map((section) => (
          <SidebarGroup key={section.label}>
            <SidebarGroupLabel className="text-[10px] uppercase tracking-[0.2em]">
              {section.label}
            </SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {section.items.map((item) => (
                  <SidebarMenuItem key={item.url}>
                    <SidebarMenuButton asChild isActive={isActive(item.url)}>
                      <Link to={item.url} className="flex items-center gap-2">
                        <item.icon className="h-4 w-4 shrink-0" />
                        <span>{item.title}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
      </SidebarContent>
      <SidebarFooter className="px-3 py-3 text-[10px] text-muted-foreground border-t border-sidebar-border">
        Konzept · 16+ · Bildungskontext
      </SidebarFooter>
    </Sidebar>
  );
}