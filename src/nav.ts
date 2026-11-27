import { LayoutGrid, BookOpen, ListChecks, Layers, NotebookPen, Library, Map as MapIcon, GraduationCap } from "lucide-react";
import type { ComponentType } from "react";

export interface NavItem { to: string; label: string; icon: ComponentType<{ size?: number; strokeWidth?: number }>; match: (p: string) => boolean }
export const NAV: NavItem[] = [
  { to: "/", label: "Overview", icon: LayoutGrid, match: (p) => p === "/" },
  { to: "/read", label: "Bible Reader", icon: BookOpen, match: (p) => p.startsWith("/read") },
  { to: "/plans", label: "Study Plans", icon: ListChecks, match: (p) => p.startsWith("/plans") },
  { to: "/studio", label: "Study Studio", icon: Layers, match: (p) => p.startsWith("/studio") },
  { to: "/notes", label: "Notes & Saves", icon: NotebookPen, match: (p) => p.startsWith("/notes") },
  { to: "/library", label: "Bible Library", icon: Library, match: (p) => p.startsWith("/library") },
  { to: "/atlas", label: "Maps & Timelines", icon: MapIcon, match: (p) => p.startsWith("/atlas") },
  { to: "/practice", label: "Practice & Review", icon: GraduationCap, match: (p) => p.startsWith("/practice") || p.startsWith("/play") },
];
export const navFor = (path: string) => NAV.find((n) => n.match(path)) ?? NAV[0];
