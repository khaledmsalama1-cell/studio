/** The studio mark. The dark block follows the text colour so it stays visible on dark. Its disc is the agent (features/agents/Disc) */
export function Logo({ className = "size-7 text-ink" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={`flex-none ${className}`} aria-hidden>
      <rect x="3" y="3" width="11" height="26" rx="3" fill="#2747E8" />
      <rect x="18" y="3" width="11" height="12" rx="3" fill="currentColor" />
      <circle cx="23.5" cy="23" r="5.5" fill="#F5C518" />
    </svg>
  );
}
