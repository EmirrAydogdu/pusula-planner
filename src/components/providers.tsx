"use client";
import { ThemeProvider } from "next-themes";
import { Toaster } from "sonner";
import type { ReactNode } from "react";
import { PlannerProvider } from "./planner-provider";
export function Providers({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
      <PlannerProvider>{children}</PlannerProvider>
      <Toaster richColors position="bottom-right" closeButton />
    </ThemeProvider>
  );
}
