import type { ResultRow, RuleRow } from "@/lib/research";

const pct = (n: number) => (n === 100 || n === 0 ? `${n}%` : `${n.toFixed(1)}%`);

/** accuracy by system and by kind of claim; the full system's row in the light */
export function AccuracyTable({ rows, note }: { rows: ResultRow[]; note: string }) {
  return (
    <figure className="flex flex-col gap-3">
      <table className="rs-table">
        <thead>
          <tr>
            <th>System</th>
            <th>All</th>
            <th>IE</th>
            <th>MATH</th>
            <th>KNOW</th>
            <th>To cloud</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.system} className={r.ours ? "is-ours" : undefined}>
              <td>{r.ours ? `${r.system} (ours)` : r.system}</td>
              <td>{r.all.toFixed(1)}</td>
              <td>{r.ie.toFixed(1)}</td>
              <td>{r.math.toFixed(1)}</td>
              <td>{r.know.toFixed(1)}</td>
              <td>{pct(r.toCloud)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <figcaption className="text-xs leading-relaxed text-white/45">{note}</figcaption>
    </figure>
  );
}

/** what each routing rule is worth, on the claims it acts on */
export function RulesTable({ rules, note }: { rules: RuleRow[]; note: string }) {
  return (
    <figure className="flex flex-col gap-3">
      <table className="rs-table">
        <thead>
          <tr>
            <th>Rule → where the claim goes</th>
            <th>Claims</th>
            <th>Local</th>
            <th>Cloud</th>
            <th>Gain</th>
          </tr>
        </thead>
        <tbody>
          {rules.map((r) => (
            <tr key={r.rule}>
              <td>
                {r.rule} → <span className={r.to === "local" ? "rs-to-local" : "rs-to-cloud"}>{r.to}</span>
              </td>
              <td>{r.claims}</td>
              <td>{r.local}</td>
              <td>{r.cloud}</td>
              <td className="rs-gain">{r.gain}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <figcaption className="text-xs leading-relaxed text-white/45">{note}</figcaption>
    </figure>
  );
}
