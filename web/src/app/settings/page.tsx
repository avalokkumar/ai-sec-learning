import { Settings } from "lucide-react";
import { ComingSoon } from "@/components/coming-soon";

export const metadata = { title: "Settings — AI-Native Security Platform Engineer" };

export default function SettingsPage() {
  return (
    <ComingSoon
      icon={Settings}
      eyebrow="Make it yours"
      title="Settings"
      description="Preferences for how the platform looks and behaves — theme, reading density, keyboard shortcuts, and how your progress is stored."
      features={[
        "Theme and reading-density controls",
        "Keyboard-shortcut reference and overrides",
        "Local progress data: export, import, and reset",
      ]}
    />
  );
}
