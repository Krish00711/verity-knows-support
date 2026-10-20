import { Link } from "@tanstack/react-router";

export function Logo({ size = "md" }: { size?: "sm" | "md" | "lg" }) {
  const wordSize = size === "sm" ? "text-lg" : size === "lg" ? "text-3xl" : "text-xl";
  const dot = size === "sm" ? "h-2 w-2" : size === "lg" ? "h-3.5 w-3.5" : "h-2.5 w-2.5";
  return (
    <Link to="/" className="inline-flex items-center gap-2 group">
      <span className={`${dot} bg-[#8B5CF6] group-hover:bg-[#22D3EE] transition-colors rounded-xs shadow-[0_0_8px_rgba(139,92,246,0.5)] block`} aria-hidden />
      <span
        className={`${wordSize} font-display leading-none text-[#F1F5F9] tracking-tight`}
      >
        Verity
      </span>
    </Link>
  );
}