import type { ResearchPaper } from "@/lib/research";

/**
 * What the system is tested on: the benchmark in a few lines, its kinds of
 * question, and (FinDVer's) one real claim from it with its answer, the
 * figure the claim gets wrong marked in the theme's light.
 */
export function BenchmarkCard({ benchmark }: { benchmark: NonNullable<ResearchPaper["benchmark"]> }) {
  const { example } = benchmark;

  return (
    <section className="flex flex-col gap-4">
      <h2 className="rs-label">The benchmark</h2>
      <p className="text-base leading-relaxed text-white/75">{benchmark.text}</p>
      <ul className="flex flex-wrap gap-2">
        {benchmark.types.map((t) => (
          <li key={t.code} className="rs-type">
            <span className="font-screen text-lg leading-none text-[var(--glow)]">{t.code}</span>
            <span className="text-xs text-white/70">{t.name}</span>
          </li>
        ))}
      </ul>

      {example && <Example example={example} />}
    </section>
  );
}

type ExampleClaim = NonNullable<NonNullable<ResearchPaper["benchmark"]>["example"]>;

function Example({ example }: { example: ExampleClaim }) {
  const [before, after] = example.claim.split(example.highlight);
  return (
    <figure className="rs-panel rs-example">
      <p className="rs-example-tag font-screen">Claim</p>
      <blockquote className="text-base leading-relaxed text-white/85">
        “{before}
        <mark className="rs-mark-hl">{example.highlight}</mark>
        {after}”
      </blockquote>
      <p className="rs-example-tag font-screen">Answer</p>
      <figcaption className="flex flex-wrap items-center gap-3 text-sm text-white/75">
        <span className="rs-stamp font-screen">{example.answer}</span>
        {example.why}
      </figcaption>
    </figure>
  );
}
