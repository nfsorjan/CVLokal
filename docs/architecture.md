# Architecture

CVLokal is a static TypeScript application. The editor, translation engine and PDF renderer run in the browser. IndexedDB stores the CV library and installed language packs. A service worker caches the application files for offline use.

## Follow an edit

1. The editor updates the active CV in memory and records an undo point. A blank draft enters the library after its first edit when autosave is enabled. [Editor events](../src/app/editor-fields.ts)
2. Autosave validates the document and checks its stored revision inside an IndexedDB transaction. If another tab has saved a newer revision, the user can export their working copy. [Document schema](../src/domain/schema.ts) · [Storage](../src/storage.ts)
3. The preview and print view render the same document. Template and pagination choices affect the layout. Section and entry IDs stay stable when content moves. [Renderer](../src/preview.ts) · [Print styles](../src/styles/_print.scss)

## Documents and backups

Each CV has its own ID, language, personal details, ordered sections and design settings. A translated CV also records its parent and source revision. JSON backups store a group of documents under the format identifier `CVLokal/1`. Import validates the group, gives each copy a new ID and restores relationships in one transaction. Password-protected backups use the browser’s Web Crypto API. [Backup format](../src/domain/backup.ts) · [Encrypted backups](../src/encrypted-backup.ts)

## Translation

Structured fields such as section names use local dictionaries. Free text goes to Bergamot in a Web Worker so the editor can remain responsive. The translation pipeline protects recognized terms and applies regional conventions. Source edits update linked versions after typing pauses. A manual edit pauses updates for that version. [Translation code](../src/translator) · [Language versions](translation.md)

## Export

The browser prints selectable text and links from the same markup shown in the preview. Balanced pagination is the default. Most templates repeat an entry heading when it continues onto another page. ATS Classic prints the entry identity once and places a continuation label on later pages. The [release audit](release-audit.md) documents how the resulting PDFs were checked.
