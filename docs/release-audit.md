# What was tested in 0.1.0

The release audit used the production build in Microsoft Edge on Windows, fictional CVs and real translation models. The table summarizes the observed results. CI runs the unit, browser, PDF and international-phone checks before packaging the site.

| Area                 | Result                                                                                                                                                                                                                                                                |
| -------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| PDF export           | All six templates printed offline with searchable text. Two PDF readers recovered a 30,000-character ATS Classic project in order at every supported font size from 9 to 13 pt.                                                                                       |
| Parser compatibility | OpenResume recovered one project at every tested font size in ATS Classic. With the other five templates, it misassigned some names or job titles.                                                                                                                    |
| Translation          | All six directions between Czech, English and Austrian German preserved “Docker Compose” and a reduction from 12 to 3 hours. Some translations used a medical term for software recovery or changed the speaker’s grammatical gender. Human review remains important. |
| Offline and privacy  | After initial setup, the browser suite disconnected, reloaded, edited, restored CVs and printed. With packs installed, it also updated translations offline. The editing and backup test observed only same-origin requests for application files.                    |
| Distribution         | Bundled translation worker files matched the installed package. The 12 model, vocabulary and shortlist files matched their pinned sizes and hashes. The release includes the component notices.                                                                       |

## Using ATS Classic

For an English-language application form, enable **Design → Include English section headings** on a Czech or German CV. You can also supply an English job title and enter your city with its country code, such as **Praha, CZ**. With these details, OpenResume recovered the accented names, cities, employers, dates and bilingual job titles in both test CVs.

Unmodified OpenResume missed the Czech phone number and dropped the Austrian country code. CVLokal exported both complete numbers as text and clickable links. The release check uses a patched OpenResume parser and verifies the full number in four PDFs. An employer’s parser may behave differently. Commercial ATS products and printing in Safari and Firefox remain unverified.

[Reproduce the checks](../CONTRIBUTING.md) · [PDF tests](../e2e/output.spec.ts) · [Translation tests](../e2e/translation.spec.ts) · [OpenResume integration](../integrations/README.md)
