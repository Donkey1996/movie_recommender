interface TagBadgeProps {
  label: string;
}

export function TagBadge({ label }: TagBadgeProps) {
  return (
    <span className="inline-flex items-center bg-[#1e1e3f] text-[#a78bfa] px-3 py-1 rounded-sm text-[11px] font-medium uppercase tracking-wider whitespace-nowrap">
      {label}
    </span>
  );
}
