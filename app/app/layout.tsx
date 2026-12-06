import { SourceToast } from "@/components/source-toast";
import { WorkspaceHeader } from "@/components/workspace-header";

// One full-screen glass surface: the navbar on top, the content below it scrolls.
export default function AppLayout({ children }: LayoutProps<"/app">) {
  return (
    <div className="glass-window">
      <WorkspaceHeader />
      <main id="workspace-content" className="workspace-content">{children}</main>
      <SourceToast />
    </div>
  );
}
