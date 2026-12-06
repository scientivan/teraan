import { NavigationRail } from "@/components/navigation-rail";
import { TabDock } from "@/components/tab-dock";
import { WorkspaceHeader } from "@/components/workspace-header";

// A glass window floating over the room photo. The rail sits outside it on the left, the
// dock overlaps its bottom edge, and only the content area scrolls.
export default function AppLayout({ children }: LayoutProps<"/app">) {
  return (
    <div className="workspace-stage">
      <NavigationRail />
      <div className="glass-window">
        <WorkspaceHeader />
        <main id="workspace-content" className="workspace-content">{children}</main>
      </div>
      <TabDock />
    </div>
  );
}
