import { WorkspaceHeader } from "@/components/workspace-header";

export default function AppLayout({ children }: LayoutProps<"/app">) {
  return (
    <div className="mx-auto w-full max-w-[1320px] px-3 py-4 sm:px-6 sm:py-8 lg:py-11">
      <div className="glass-window">
        <WorkspaceHeader />
        <main id="workspace-content" className="min-w-0 p-3 sm:p-5 lg:p-6">{children}</main>
      </div>
    </div>
  );
}
