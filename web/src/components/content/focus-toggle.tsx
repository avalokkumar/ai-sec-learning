"use client";

import { Maximize2, Minimize2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { useUI } from "@/store/ui";

/**
 * Toggles distraction-free reading. focusMode already hides the app sidebar
 * (see AppShell); the reader also hides its side panels when it's on.
 */
export function FocusToggle() {
  const { focusMode, toggleFocusMode } = useUI();
  const label = focusMode ? "Exit focus mode" : "Enter focus mode";
  return (
    <TooltipProvider delayDuration={300}>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            variant="outline"
            size="icon"
            onClick={toggleFocusMode}
            aria-label={label}
            aria-pressed={focusMode}
          >
            {focusMode ? <Minimize2 /> : <Maximize2 />}
          </Button>
        </TooltipTrigger>
        <TooltipContent>{label}</TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
