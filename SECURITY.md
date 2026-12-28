# Security

Report suspected vulnerabilities privately to the repository maintainer. Use GitHub private vulnerability reporting when available. Include the release or commit, browser version and steps to reproduce with fictional data. Keep personal CVs, passwords and access tokens out of reports.

## What the application protects

- **Imports.** CVLokal limits file size and validates documents before writing them. The renderer escapes user text and filters website links to HTTP and HTTPS.
- **Network access.** The production content security policy limits resource origins. Translation packs use fixed URLs, omit credentials, reject redirects and undergo size and SHA-256 checks before storage.
- **Local records.** Revision checks prevent one tab from silently overwriting a newer edit in another. Encrypted backups protect exported files with a password.

Browser profile access, privileged extensions and a compromised host or dependency can expose CV data. The project’s own verification covers Chromium-family browsers. It has not undergone an independent security audit. See the privacy guide for storage and deletion controls. [Privacy guide](PRIVACY.md)
