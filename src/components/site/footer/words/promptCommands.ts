import { PROFILE, SECTION_ORDER, SECTIONS } from "@/lib/site";

/** what Enter does besides print: go to a page, open a tab, start an email */
export type Go = { kind: "page" | "tab" | "mail"; href: string };
export type Result = { out: string; go?: Go };

const page = (href: string, out = `opening ${href}`): Result => ({ out, go: { kind: "page", href } });
const tab = (name: string, href: string): Result => ({ out: `opening ${name} in a new tab`, go: { kind: "tab", href } });

/** everything the prompt can be sent to, by name */
const PLACES = new Map<string, Result>([
  ...SECTION_ORDER.map((id) => [id, page(SECTIONS[id].route)] as const),
  ["github", tab("GitHub", PROFILE.github)],
  ["linkedin", tab("LinkedIn", PROFILE.linkedin)],
  ["resume", page(PROFILE.resume)],
]);

const mail: Result = { out: `writing to ${PROFILE.email}`, go: { kind: "mail", href: `mailto:${PROFILE.email}` } };

const COMMANDS = new Map<string, Result>([
  ["help", { out: "ls · whoami · cd projects · open github · mail · clear" }],
  ["ls", { out: `${SECTION_ORDER.map((id) => `${id}/`).join("  ")}  github  linkedin  resume` }],
  ["whoami", { out: `${PROFILE.name}, ${PROFILE.program} at the ${PROFILE.school}` }],
  ["clear", { out: "" }],
  ["mail", mail],
  ["mail jayden", mail],
  ...PLACES,
  ...[...PLACES].map(([name, result]) => [`open ${name}`, result] as const),
  ...SECTION_ORDER.map((id) => [`cd ${id}`, PLACES.get(id)!] as const),
]);

/** case, stray spaces, `ls`'s trailing slash and résumé's accents don't matter */
const tidy = (input: string) =>
  input.toLowerCase().replaceAll("é", "e").replace(/\s+/g, " ").trimStart().replace(/[ /]+$/, "");

export function run(input: string): Result {
  const line = tidy(input);
  if (!line) return { out: "" };
  return COMMANDS.get(line) ?? { out: `rotomshell: ${input.trim()}: not found, try help` };
}

/** what Tab makes of a half-typed line: as far as every match agrees. `null`
 *  when that adds nothing, so Tab is left to move the focus on */
export function complete(input: string): string | null {
  const typed = input.toLowerCase().replaceAll("é", "e").trimStart();
  if (!typed) return null;
  const hits = [...COMMANDS.keys()].filter((c) => c.startsWith(typed));
  if (!hits.length) return null;
  let common = hits[0];
  for (const hit of hits) while (!hit.startsWith(common)) common = common.slice(0, -1);
  return common.length > typed.length ? common : null;
}
