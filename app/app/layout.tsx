import { WorkspaceHeader } from "@/components/workspace-header";

export default function AppLayout({ children }: LayoutProps<"/app">) {
  return (
    <div className="glass-window">
      <WorkspaceHeader />
      <main id="workspace-content" className="min-w-0 p-3 sm:p-5 lg:p-6">{children}</main>
    </div>
  );
}
