"use client";

interface RerollButtonProps {
  onClick: () => void;
  loading?: boolean;
}

export function RerollButton({ onClick, loading = false }: RerollButtonProps) {
  return (
    <button
      onClick={onClick}
      disabled={loading}
      className="inline-flex items-center gap-2 bg-[#a78bfa] hover:bg-[#7c3aed] disabled:opacity-50 text-[#0a0a0a] font-bold text-[11px] uppercase tracking-[2px] px-5 py-2.5 rounded-sm transition-colors duration-150 cursor-pointer disabled:cursor-not-allowed"
    >
      <span className={loading ? "animate-spin inline-block" : "inline-block"}>⟳</span>
      {loading ? "Loading..." : "Reroll"}
    </button>
  );
}
