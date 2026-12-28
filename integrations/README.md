# OpenResume compatibility check

CVLokal’s release checks use OpenResume to verify that an applicant’s full international phone number can be recovered from a PDF. The check runs locally on four fictional Czech and Austrian German CVs. The parser is a development dependency, separate from the shipped editor.

After running the build and browser tests, run this command from the repository root:

```sh
npm run check:ats
```

The check installs isolated dependencies, fetches the pinned OpenResume revision, applies the patch and compares each imported phone number with the fixture. To use a local Git checkout, set `OPENRESUME_REPOSITORY` to its absolute path.

## For OpenResume maintainers

The patch preserves the leading plus, country code and formatting on international numbers. To use it in your own OpenResume deployment, apply it to the revision below and rebuild the parser. Existing PDFs can be imported again directly.

[Parser patch](openresume-international-phones.patch) · [Tested revision](https://github.com/xitanggg/open-resume/tree/4f8255a2c763479837f69f1dccf2a3338730cd79) · [OpenResume license](OpenResume-LICENSE.txt)
