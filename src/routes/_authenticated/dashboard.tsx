import { createFileRoute } from "@tanstack/react-router";
import { DashboardShell } from "@/components/verity/dashboard-shell";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({ meta: [{ title: "Verity Dashboard" }] }),
  component: DashboardShell,
});