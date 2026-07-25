export function PulseDot({ label }: { label?: string }) {
  return (
    <span className="inline-flex items-center gap-2 text-xs text-[#8A8A9A]">
      <span className="relative flex h-2 w-2">
        <span className="absolute inline-flex h-full w-full rounded-full bg-[#E8B84B] opacity-60 animate-ping" />
        <span className="relative inline-flex rounded-full h-2 w-2 bg-[#E8B84B]" />
      </span>
      {label}
    </span>
  );
}