import { Link, Outlet, useLocation, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useSession } from "@/lib/auth-hooks";
import { supabase } from "@/integrations/supabase/client";
import { Logo } from "@/components/verity/logo";
import { initials } from "@/lib/format";
import {
  Hexagon,
  Menu,
  BookOpen,
  TrendingUp,
  Settings as SettingsIcon,
  Bell,
  Building2,
  ExternalLink,
  ChevronRight,
} from "lucide-react";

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
  const { user, profile } = useSession();
  const location = useLocation();
  const navigate = useNavigate();
  const path = location.pathname;
  const [companyName, setCompanyName] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    (async () => {
      try {
        const { data } = await (supabase as any)
          .from("company_members")
          .select("company_id, companies:company_id(name)")
          .eq("user_id", user.id)
          .maybeSingle();

        if (data?.companies && typeof data.companies === "object" && "name" in data.companies) {
          setCompanyName((data.companies as { name: string }).name);
        } else {
          setCompanyName("Viscova");
        }
      } catch {
        setCompanyName("Viscova");
      }
    })();
  }, [user]);

  const signOut = async () => {
    await supabase.auth.signOut();
    navigate({ to: "/login" });
  };

  const currentTitle = pageTitle(path);

  return (
    <div className="min-h-screen flex bg-[#090D18] text-[#F1F5F9]">
      {/* Skip link */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-surface focus:px-4 focus:py-2 focus:text-foreground focus:ring-2 focus:ring-ring"
      >
        Skip to content
      </a>
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex fixed inset-y-0 left-0 w-[240px] flex-col bg-[#101626] border-r border-[#273249] p-4 z-20">
        <div className="px-2 pb-4 border-b border-[#273249]">
          <Logo size="md" />
        </div>

        {/* Company indicator pill */}
        <div className="mt-4 px-2 py-2 rounded-md bg-[#151D30] border border-[#273249] flex items-center gap-2.5">
          <div className="h-6 w-6 rounded bg-[#8B5CF6]/20 border border-[#8B5CF6]/40 flex items-center justify-center text-[#8B5CF6]">
            <Building2 className="h-3.5 w-3.5" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[10px] uppercase font-mono tracking-wider text-[#94A3B8]">Company</p>
            <p className="text-xs font-semibold text-[#F1F5F9] truncate">{companyName || "Viscova"}</p>
          </div>
        </div>

        {/* Navigation list */}
        <nav className="flex-1 mt-5 space-y-1" aria-label="Main Navigation">
          {NAV.map((item) => {
            const active = item.exact ? path === item.to : path.startsWith(item.to);
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-all relative group ${
                  active
                    ? "bg-[#151D30] text-[#F1F5F9] shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] border border-[#273249]/80"
                    : "text-[#94A3B8] hover:bg-[#151D30]/60 hover:text-[#F1F5F9]"
                }`}
              >
                {active && (
                  <span className="absolute left-0 top-1.5 bottom-1.5 w-[3px] bg-[#8B5CF6] rounded-r shadow-[0_0_8px_rgba(139,92,246,0.8)]" />
                )}
                <item.icon
                  className={`h-4 w-4 transition-colors ${
                    active ? "text-[#8B5CF6]" : "text-[#94A3B8] group-hover:text-[#F1F5F9]"
                  }`}
                />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* User profile footer */}
        <div className="border-t border-[#273249] pt-4 mt-auto">
          <div className="flex items-center gap-3 px-2 py-2 rounded-md bg-[#151D30]/50 border border-[#273249]/60">
            <div className="h-8 w-8 bg-[#8B5CF6] text-white flex items-center justify-center rounded-md text-xs font-semibold shadow-[0_0_10px_rgba(139,92,246,0.3)]">
              {initials(profile?.full_name || profile?.email || "AG")}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-medium text-[#F1F5F9] truncate">
                {profile?.full_name || "Agent"}
              </p>
              <p className="text-[10px] uppercase font-mono tracking-wider text-[#8B5CF6]">
                {profile?.role ?? "agent"}
              </p>
            </div>
          </div>
          <button
            onClick={signOut}
            className="w-full mt-2 text-left text-xs px-2.5 py-1.5 rounded text-[#94A3B8] hover:text-[#EF4444] hover:bg-[#151D30] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            Sign out
          </button>
        </div>
      </aside>

      {/* Main content container */}
      <div className="flex-1 md:ml-[240px] flex flex-col min-w-0">
        <header className="sticky top-0 z-30 h-14 border-b border-[#273249] bg-[#090D18]/90 backdrop-blur px-6 lg:px-8 flex items-center justify-between">
          {/* Breadcrumb title */}
          <div className="flex items-center gap-2 text-xs font-medium text-[#94A3B8]">
            <span className="hover:text-[#F1F5F9] transition-colors">Verity</span>
            <ChevronRight className="h-3.5 w-3.5 text-[#64748B]" />
            <span className="hover:text-[#F1F5F9] transition-colors">Dashboard</span>
            {currentTitle !== "Overview" && (
              <>
                <ChevronRight className="h-3.5 w-3.5 text-[#64748B]" />
                <span className="text-[#F1F5F9] font-semibold">{currentTitle}</span>
              </>
            )}
          </div>

          <div className="flex items-center gap-3">
            <button
              className="h-8 w-8 rounded-md flex items-center justify-center text-[#94A3B8] hover:text-[#F1F5F9] hover:bg-[#151D30] border border-transparent hover:border-[#273249] transition-colors relative focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              title="Notifications"
              aria-label="Notifications"
            >
              <Bell className="h-4 w-4" />
              <span className="absolute top-1.5 right-1.5 h-1.5 w-1.5 bg-[#8B5CF6] rounded-full shadow-[0_0_6px_rgba(139,92,246,0.8)]" />
            </button>
            <Link
              to="/chat"
              className="inline-flex items-center gap-1.5 text-xs text-[#F1F5F9] bg-[#151D30] hover:bg-[#1B243B] border border-[#273249] hover:border-[#8B5CF6]/50 px-3 py-1.5 rounded-md transition-all shadow-xs"
            >
              <span>Customer Chat</span>
              <ExternalLink className="h-3 w-3 text-[#94A3B8]" />
            </Link>
          </div>
        </header>

        <main id="main-content" className="flex-1 p-6 lg:p-8 animate-fade-in max-w-7xl w-full">
          <Outlet />
        </main>
      </div>

      {/* Mobile bottom navigation */}
      <nav aria-label="Mobile Navigation" className="md:hidden fixed bottom-0 inset-x-0 bg-[#101626] border-t border-[#273249] flex justify-around py-2 z-40">
        {NAV.map((item) => {
          const active = item.exact ? path === item.to : path.startsWith(item.to);
          return (
            <Link
              key={item.to}
              to={item.to}
              className={`p-2 rounded-md transition-colors ${
                active ? "text-[#8B5CF6] bg-[#151D30]" : "text-[#94A3B8]"
              }`}
              aria-label={item.label}
            >
              <item.icon className="h-5 w-5" />
            </Link>
          );
        })}
      </nav>
    </div>
  );
}