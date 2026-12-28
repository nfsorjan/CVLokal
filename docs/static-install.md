# Run the CVLokal static release

Extract the entire ZIP into one folder. Open a terminal there and start a local server with Python:

```sh
python -m http.server 8000 --bind 127.0.0.1
```

Open <http://localhost:8000/>. Choose your language, theme, template and sections to create a blank CV. With autosave enabled, your first edit adds it to **My CVs**. Use **Export → Print / Save PDF** to print it.

## Offline use and backups

Open the app once while connected. **Privacy & storage → Offline access** shows when it is ready. Translation also needs an initial download for each language direction. Use the same browser profile, address and port to reopen your library.

Before moving the installation or clearing browser storage, export a backup from **Privacy & storage**. To restore an encrypted `.cvlokal` file, choose **Restore encrypted backup**, enter the original password, select **Unlock backup**, then **Restore CVs**. The restored documents appear as new copies.

For a shared installation, serve the extracted files from a static HTTPS host. Configure the host to serve `.wasm` files as `application/wasm`.
