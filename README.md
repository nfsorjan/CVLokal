# CVLokal

**A privacy-first CV builder for people applying across Czechia, Austria, Germany and Switzerland.** Write your CV in Czech, German or English, keep a version for each market, and export a searchable PDF. CVLokal is free and open source. Editing, translation and PDF creation all happen on your device.

[Try it locally](#run-locally) · [See the templates](#choose-a-template) · [Explore the test results](docs/release-audit.md)

![CVLokal editor with personal details on the left and a live CV preview on the right](docs/images/workspace.png)

## Built for cross-border applications

Imagine applying for a position in Brno, a role in Linz and an English-speaking team in Berlin. Your experience is the same. The language, terminology and audience change.

- **Keep one original.** Add a qualification once and your linked language versions update. Edit a translation yourself and CVLokal preserves that wording by pausing automatic updates for that version.
- **Write for the market.** Choose Czech, English, Austrian German, German for Germany or Swiss German. Regional date formats, section headings and spelling follow the document language. A per-version glossary lets you choose how qualifications and specialist terms appear.
- **Keep your work history private.** You can build a CV without signing up. The app downloads translation models after you approve them, then translates directly in your browser. Your contact details and employment history stay on your device. Once the app and language packs are installed, you can work offline.
- **Take your work with you.** Export a PDF for an employer and an editable backup for yourself. Password-protected backups let you move your CV library between devices.

## Choose a template

![Gallery of the Alpine, Engineer, ATS Classic, Nordic, Executive and Graduate CV templates](e2e/snapshots/template-gallery.png)

Start with a blank CV and choose the sections you need. Adjust the layout beside the live preview, then use **Export → Print / Save PDF**. Choose **ATS Classic** when an employer uses an applicant tracking system to fill out an application form. For a Czech or German CV, you can include English section headings and job titles to help an English-language parser. Review the imported fields before submitting.

## Run locally

**From a release:** Extract the static ZIP and serve the folder locally. The packaged app needs no Node.js installation. [Static installation guide](docs/static-install.md)

**From source:** Use Node.js 22.14 or later in the 22.x series. From the repository root, run the commands below and open the local address printed by Vite.

```sh
npm ci
npm run dev
```

## How we verify it

The browser tests disconnect the network and print all six templates. Two PDF readers check that a 30,000-character project survives pagination in reading order. Translation tests exercise Czech, English and Austrian German in all six directions. Review translated wording before sending your CV, and double-check any fields an employer’s application form fills in from your PDF.

[Release findings](docs/release-audit.md) · [Architecture](docs/architecture.md) · [Run the checks](CONTRIBUTING.md)

[Translation guide](docs/translation.md) · [Privacy and backups](PRIVACY.md) · [Security reporting](SECURITY.md) · [MIT license](LICENSE) · [Third-party notices](THIRD_PARTY_NOTICES.md)
