# Third-party notices

Original application code and the document logo are licensed under MIT. Complete notices are included in [public/licenses](public/licenses) and distributed with the static build.

| Component                               | Role                                                 | License                   |
| --------------------------------------- | ---------------------------------------------------- | ------------------------- |
| Dexie                                   | IndexedDB operations                                 | Apache-2.0                |
| Zod                                     | Runtime schema validation                            | MIT                       |
| i18next                                 | Interface dictionaries                               | MIT                       |
| Bootstrap Reboot                        | Base styles                                          | MIT                       |
| Lucide, including Feather-derived icons | Interface icons                                      | ISC and MIT notices       |
| Workbox modules                         | Service worker and precaching                        | MIT                       |
| Babel runtime                           | Library helpers                                      | MIT                       |
| Bergamot Translator 0.4.9               | On-device translation worker and WebAssembly runtime | MPL-2.0                   |
| DM Sans, Lora                           | Locally embedded variable fonts                      | SIL Open Font License 1.1 |

The bundled WOFF2 fonts were repackaged from Google Fonts variable fonts. Their original OFL notices accompany them. [DM Sans source](https://github.com/google/fonts/tree/main/ofl/dmsans) · [Lora source](https://github.com/google/fonts/tree/main/ofl/lora)

## Translation runtime and optional models

The static release includes the unmodified worker files from `@browsermt/bergamot-translator@0.4.9`. Source and build instructions are available in the [Bergamot source repository at the npm revision](https://github.com/browsermt/bergamot-translator/tree/8cc5d0495479c9ec56eafafd6bcd7fb5b929ca98). The upstream WebAssembly glue identifies its build as `v0.4.5+4917c11`. [Worker build source](https://github.com/browsermt/bergamot-translator/tree/4917c11) · [MPL notice](public/licenses/bergamot.txt)

Optional English, German and Czech model files come from the Bergamot project registry. The static ZIP excludes these models. Pinned file hashes and sizes are in [the model manifest](src/model-registry.json). [Upstream registry](https://bergamot.s3.amazonaws.com/models/index.json) · [Firefox translation models and license](https://github.com/mozilla/firefox-translations-models)

The four directions in the application manifest (csen, encs, deen and ende) match the 12 model, vocabulary and shortlist checksums in Mozilla’s Firefox Translations registry 0.3.4. The corresponding model release carries the Mozilla Public License 2.0. [Pinned Firefox registry](https://github.com/mozilla/firefox-translations/blob/db4abc43feda835617542bcee1451c076b4220c1/extension/model/modelRegistry.js) · [Model release license](https://github.com/mozilla/firefox-translations-models/blob/0.3.4/LICENSE)
