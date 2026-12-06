import { WorkspaceHeader } from "@/components/workspace-header";

export default function AppLayout({ children }: LayoutProps<"/app">) {
  return (
    <div className="glass-window workspace-shell">
      <WorkspaceHeader />
      <main id="workspace-content" className="workspace-content">{children}</main>
    </div>
  );
}
