export {
    schema,
    templates,
    kinds,
    defaults,
    type Resume,
    type Entry,
    type Section,
} from "./domain/schema";
export {
    defaultSections,
    makeResume,
    newEntry,
    newSection,
    move,
} from "./domain/resume";
export { safeURL } from "./domain/url";
export { parseBackup } from "./domain/backup";

export type TranslationOptions = NonNullable<
    import("./domain/schema").Resume["translationOptions"]
>;
