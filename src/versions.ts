import { schema, type Resume } from "./domain";
import { type Language, names } from "./languages";
import { translateLocally } from "./local-engine";
export function family(r: Resume, all: ReadonlyMap<string, Resume>) {
  const seen = new Set<string>();
  let source = r;
  while (source.parent && all.has(source.parent) && !seen.has(source.parent)) {
    seen.add(source.id);
    source = all.get(source.parent)!;
  }
  return {
    source,
    versions: [...all.values()].filter((x) => x.parent === source.id),
  };
}
export async function generateVersion(
  source: Resume,
  target: Language,
  previous: Resume | undefined,
  signal: AbortSignal,
  download: boolean,
  progress: (msg: string) => void,
) {
  const copy = structuredClone(source);
  const fields: { value: string; set: (v: string) => void }[] = [];
  function add<T extends object, K extends keyof T>(obj: T, key: K) {
    const value = obj[key];
    if (typeof value === "string" && value.trim())
      fields.push({ value, set: (v) => Object.assign(obj, { [key]: v }) });
  }
  add(copy.personal, "headline");
  add(copy.personal, "availability");
  if (
    !copy.personal.relocationMode ||
    copy.personal.relocationMode === "custom"
  )
    add(copy.personal, "relocation");
  for (const s of copy.sections) {
    if (s.name !== s.kind) add(s, "name");
    for (const e of s.entries) {
      add(e, "details");
      if (
        [
          "Experience",
          "Education",
          "Volunteering",
          "Skills",
          "Languages",
          "Custom section",
        ].includes(s.kind)
      )
        add(e, "title");
      if (
        ![
          "Experience",
          "Education",
          "Volunteering",
          "Commercial projects",
          "Open-source projects",
          "Projects",
          "Publications",
          "Certifications",
          "Awards",
        ].includes(s.kind)
      )
        add(e, "subtitle");
    }
  }
  const unique = [...new Set(fields.map((f) => f.value))];
  const result = await translateLocally(
    unique,
    source.language,
    target,
    signal,
    download,
    progress,
  );
  const byText = new Map(unique.map((v, n) => [v, result[n]]));
  fields.forEach((f) => f.set(byText.get(f.value)!));
  const now = new Date().toISOString();
  Object.assign(copy, {
    id: previous?.id ?? crypto.randomUUID(),
    parent: source.id,
    language: target,
    sourceUpdated: source.updated,
    liveTranslation: true,
    title: source.title.slice(0, 460) + " · " + names[target],
    created: previous?.created ?? now,
    updated: now,
  });
  return schema.parse(copy);
}
