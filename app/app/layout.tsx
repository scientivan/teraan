import { Sidebar } from "@/components/sidebar";

export default function AppLayout({ children }: LayoutProps<"/app">) {
  return (
    <div className="mx-auto flex w-full max-w-[1320px] gap-4 p-4 max-lg:flex-col">
      <Sidebar />
      <main className="min-w-0 flex-1">{children}</main>
    </div>
  );
}
