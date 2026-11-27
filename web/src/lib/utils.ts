import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Domain → accent color token key (used for badges/rings). */
export const DOMAIN_META: Record<string, { label: string; hue: string }> = {
  foundations: { label: "Foundations", hue: "210" },
  apis: { label: "APIs", hue: "160" },
  security: { label: "Security", hue: "0" },
  platform: { label: "Platform", hue: "265" },
  siem: { label: "SIEM", hue: "25" },
  observability: { label: "Observability", hue: "190" },
  data: { label: "Data", hue: "45" },
  mcp: { label: "MCP", hue: "280" },
  agents: { label: "Agents", hue: "330" },
  architecture: { label: "Architecture", hue: "120" },
};

export const LEVEL_ORDER = ["Foundation", "Basic", "Intermediate", "Advanced"] as const;

export function levelBadgeClass(level: string): string {
  switch (level) {
    case "Advanced":
      return "bg-danger/10 text-danger border-danger/30";
    case "Intermediate":
      return "bg-warn/10 text-warn border-warn/30";
    case "Basic":
      return "bg-accent/10 text-accent border-accent/30";
    default:
      return "bg-muted text-muted-foreground border-border";
  }
}
