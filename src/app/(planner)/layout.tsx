import { AppShell } from "@/components/app-shell";
import { EditorProvider } from "@/components/editors";
export default function PlannerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <AppShell>
      <EditorProvider>{children}</EditorProvider>
    </AppShell>
  );
}
