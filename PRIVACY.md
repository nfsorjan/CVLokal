# Privacy and storage

Your CV text, photos and translations are processed in your browser. CVLokal stores documents in IndexedDB and interface preferences in localStorage. The editor uses bundled fonts and icons and has no accounts, analytics or advertising.

## Network access

Opening the app requests files from its static host, which can see ordinary connection information such as your IP address. If you approve a language download, the browser requests fixed model files from `bergamot.s3.amazonaws.com`. That host can see the requested language direction. These requests omit credentials and contain no CV text. Once installed, the app and downloaded language packs work offline.

## Your library

Use the same browser profile and site address, including the port, to access saved CVs. Anyone with access to that profile may be able to read them. Turning off autosave keeps future edits in memory. Clearing browser storage can erase your library.

- **Back up:** Open **Privacy & storage** to export the library or create an encrypted backup. Keep its password. A lost password cannot be recovered.
- **Restore:** Choose **Restore encrypted backup**, unlock the file and confirm **Restore CVs**. This saves new copies even when autosave is off.
- **Delete:** Use **Privacy & storage** to delete saved CVs, remove offline files or remove language packs. Downloaded backups and exported PDFs are separate files that you control.
