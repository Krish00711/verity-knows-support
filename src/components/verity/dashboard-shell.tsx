import { Link, Outlet, useLocation, useNavigate } from "@tanstack/react-router";
import { useSession } from "@/lib/auth-hooks";
import { supabase } from "@/integrations/supabase/client";
import { Logo } from "@/components/verity/logo";
import { initials } from "@/lib/format";
import { Hexagon, Menu, BookOpen, TrendingUp, Settings as SettingsIcon, Bell } from "lucide-react";

const NAV = [
  { to: "/dashboard", label: "Overview", icon: Hexagon, exact: true },
  { to: "/dashboard/tickets", label: "Tickets", icon: Menu },
  { to: "/dashboard/knowledge", label: "Knowledge Base", icon: BookOpen },
  { to: "/dashboard/analytics", label: "Analytics", icon: TrendingUp },
  { to: "/dashboard/settings", label: "Settings", icon: SettingsIcon },
];

function pageTitle(path: string): string {
  if (path.startsWith("/dashboard/tickets")) return "Tickets";
  if (path.startsWith("/dashboard/knowledge")) return "Knowledge Base";
  if (path.startsWith("/dashboard/analytics")) return "Analytics";
  if (path.startsWith("/dashboard/settings")) return "Settings";
  return "Overview";
}

export function DashboardShell() {
  const { profile } = useSession();
  const location = useLocation();
  const navigate = useNavigate();
  const path = location.pathname;

  const signOut = async () => {
    await supabase.auth.signOut();
    navigate({ to: "/login" });
  };

  return (
    <div className="min-h-screen flex bg-[#09090E]">
      <aside className="hidden md:flex fixed inset-y-0 left-0 w-[220px] flex-col bg-[#111118] border-r border-[#2A2A38] p-4">
        <div className="px-2 pb-4 border-b border-[#2A2A38]">
          <Logo />
        </div>
        <nav className="flex-1 mt-4 space-y-0.5">
          {NAV.map((item) => {
            const active = item.exact ? path === item.to : path.startsWith(item.to);
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`flex items-center gap-3 px-3 py-2 rounded-sm text-sm transition-colors relative ${
                  active
                    ? "bg-[#1C1C27] text-[#E8B84B]"
                    : "text-[#8A8A9A] hover:bg-[#1C1C27] hover:text-[#F0EFE9]"
                }`}
              >
                {active && (
                  <span className="absolute left-0 top-1 bottom-1 w-[3px] bg-[#E8B84B]" />
                )}
                <item.icon className="h-4 w-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="border-t border-[#2A2A38] pt-4 mt-4">
          <div className="flex items-center gap-3 px-2 py-2">
            <div className="h-8 w-8 bg-[#E8B84B] text-[#09090E] flex items-center justify-center rounded-sm text-xs font-medium">
              {initials(profile?.full_name || profile?.email || "AG")}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm text-[#F0EFE9] truncate">{profile?.full_name || "Agent"}</p>
              <p className="text-[10px] uppercase tracking-wider text-[#E8B84B]">
                {profile?.role ?? "agent"}
              </p>
            </div>
          </div>
          <button
            onClick={signOut}
            className="w-full text-left text-xs px-2 py-1.5 text-[#8A8A9A] hover:text-[#EF4444]"
          >
            Sign out
          </button>
        </div>
      </aside>

      <div className="flex-1 md:ml-[220px] flex flex-col min-w-0">
        <header className="sticky top-0 z-30 h-14 border-b border-[#2A2A38] bg-[#09090E]/90 backdrop-blur px-8 flex items-center justify-between">
          <h1 className="font-display text-2xl">{pageTitle(path)}</h1>
          <div className="flex items-center gap-4">
            <button className="text-[#8A8A9A] hover:text-[#E8B84B] relative">
              <Bell className="h-4 w-4" />
              <span className="absolute -top-1 -right-1 h-1.5 w-1.5 bg-[#E8B84B] rounded-full" />
            </button>
            <Link
              to="/chat"
              className="text-xs text-[#8A8A9A] hover:text-[#E8B84B] border border-[#2A2A38] hover:border-[#E8B84B] px-3 py-1.5 rounded-md"
            >
              Open Chat ↗
            </Link>
          </div>
        </header>
        <main className="flex-1 p-8 animate-fade-in">
          <Outlet />
        </main>
      </div>

      {/* Mobile bottom nav */}
      <div className="md:hidden fixed bottom-0 inset-x-0 bg-[#111118] border-t border-[#2A2A38] flex justify-around py-2 z-40">
        {NAV.map((item) => {
          const active = item.exact ? path === item.to : path.startsWith(item.to);
          return (
            <Link
              key={item.to}
              to={item.to}
              className={`p-2 rounded ${active ? "text-[#E8B84B]" : "text-[#8A8A9A]"}`}
            >
              <item.icon className="h-5 w-5" />
            </Link>
          );
        })}
      </div>
    </div>
  );
}