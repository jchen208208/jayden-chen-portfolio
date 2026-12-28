import type { Award } from "@/lib/site";

/** What's under an award, like a museum's: its rank, what it's for, and whose. */
export function Label({ award }: { award: Award }) {
  return (
    <div className="award-label">
      <span className="award-rank font-screen uppercase leading-none">{award.rank}</span>
      <span className="font-title text-sm uppercase leading-tight tracking-wide text-white md:text-base">
        {award.title}
      </span>
      {(award.org || award.date) && (
        <span className="font-mono text-[11px] uppercase tracking-wide text-white/50">
          {[award.org, award.date?.slice(0, 4)].filter(Boolean).join(" · ")}
        </span>
      )}
      {award.summary && <span className="font-mono text-xs leading-snug text-white/60">{award.summary}</span>}
    </div>
  );
}
