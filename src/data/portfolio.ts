import type { LucideIcon } from "lucide-react";
import {
  BriefcaseBusiness,
  Code2,
  Cpu,
  Github,
  Linkedin,
  Rocket,
  ScrollText,
  Sparkles,
} from "lucide-react";

export type Project = {
  title: string;
  tag: string;
  description: string;
  mediaKind: "gif" | "video" | "simulation" | "photo";
  accent: string;
};

export type ExperienceItem = {
  title: string;
  organization: string;
  timeframe: string;
  summary: string;
};

export type LinkItem = {
  label: string;
  href: string;
  icon: LucideIcon;
};

export const projects: Project[] = [
  {
    title: "Simulation Lab",
    tag: "Physics + AI",
    description:
      "Placeholder for a looping simulation capture: particle systems, controls, and model-driven behavior.",
    mediaKind: "simulation",
    accent: "#39ffbe",
  },
  {
    title: "Interactive Tool",
    tag: "Product prototype",
    description:
      "Placeholder for a UI walkthrough gif or short video showing a polished engineering tool in motion.",
    mediaKind: "gif",
    accent: "#7c5cff",
  },
  {
    title: "Data Story",
    tag: "Visualization",
    description:
      "Placeholder for a visual analytics project with animated charts, state transitions, and technical notes.",
    mediaKind: "video",
    accent: "#ff4fd8",
  },
  {
    title: "Creative System",
    tag: "Generative media",
    description:
      "Placeholder for screenshots, process photos, or media generated from a custom creative pipeline.",
    mediaKind: "photo",
    accent: "#ffd166",
  },
];

export const experience: ExperienceItem[] = [
  {
    title: "Software Engineer",
    organization: "Work Experience Placeholder",
    timeframe: "Recent role",
    summary:
      "Replace with a concise description of engineering impact, product areas, and measurable outcomes.",
  },
  {
    title: "Technical Project Builder",
    organization: "Independent Projects",
    timeframe: "Ongoing",
    summary:
      "Hands-on portfolio work across interactive systems, simulation, data visualization, and frontend craft.",
  },
  {
    title: "Cross-functional Collaborator",
    organization: "Teams and Clients",
    timeframe: "Prior work",
    summary:
      "Placeholder for communication, planning, mentoring, stakeholder management, and delivery highlights.",
  },
];

export const skills = [
  { label: "React", icon: Code2 },
  { label: "TypeScript", icon: Code2 },
  { label: "Three.js", icon: Sparkles },
  { label: "Simulation", icon: Cpu },
  { label: "Product UI", icon: Rocket },
  { label: "Systems Design", icon: BriefcaseBusiness },
];

export const profileLinks: LinkItem[] = [
  {
    label: "GitHub",
    href: "https://github.com/your-github-username",
    icon: Github,
  },
  {
    label: "LinkedIn",
    href: "https://www.linkedin.com/in/your-linkedin-profile",
    icon: Linkedin,
  },
  {
    label: "Resume",
    href: "./resume-placeholder.pdf",
    icon: ScrollText,
  },
];
