# Contributing to CVLokal

Use Node.js 22.14 or later in the 22.x series, npm and Python. From the repository root, install the development dependencies:

```sh
npm ci
python -m pip install -r requirements-dev.txt
npx playwright install chromium
```

## Verify a change

```sh
npm run format:check
npm run lint
npm run typecheck
npm test
npm audit --audit-level=high
npm run build
npm run e2e
npm run check:ats
```

The browser tests use the production build and download verified translation fixtures on their first run. The ATS check reads the fictional PDFs those tests produce. Set `CV_BROWSER` to an installed Chromium-family executable if you want to test with that browser. On Linux, CI installs Chromium and its system dependencies with `npx playwright install --with-deps chromium`.

Use `npm run format` to apply the project’s formatting. Keep personal data out of fixtures and screenshots. When changing a template, inspect a printed multi-page CV as well as the preview. When changing storage or network behavior, cover existing records, imports and offline use. The [architecture guide](docs/architecture.md) identifies the relevant source files.

## Publish a release

The current release is **0.1.0**. Configure the repository’s Pages source as **GitHub Actions**. The Pages workflow validates and deploys the static build from `main`. To publish the release ZIP, tag the reviewed commit with the package version prefixed by `v` (currently `v0.1.0`). The release workflow checks the version and packages the validated build.

[Validation workflow](.github/workflows/ci.yml) · [Release workflow](.github/workflows/release.yml)
