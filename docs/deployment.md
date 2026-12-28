# Public deployment handoff

The deployment artifact is the audited static tree under `web/dist`, also available as a ZIP with checksums under `release`. It includes source and derived data. No service, API key, server-side routing or background task is required.

1. Review the current release checklist and complete the owner declarations in the draft form. Keep the form and personal details outside the public tree.
2. On approval, publish the audited commit through the repository's existing production process. Keep the previous Git revision and build available for rollback. The candidate must be served from `https://amirm11248.github.io/taktatlas-berlin/` or the explicitly chosen equivalent HTTPS URL.
3. Run the GitHub verification workflow on the published commit. Compare the public `v2/manifest.json`, `SHA256SUMS` and source archive with the local files. Verify root and query-string URLs, including `?view=ranking&objective=equity&date=20270107`, the legacy link `?view=ranking&simulate=1&line=256`, and `?view=map` and `?view=method`.
4. Run production browser QA with `TAKTATLAS_TEST_URL` set to the HTTPS base and download the archive from the public site. Confirm relative assets, downloadable data, clipboard-generated links and no runtime external dependencies.
5. Update the draft with the verified live app and exact public source revision. The official form is sent as DOCX or PDF by email. Use a link for files over 10 MB. The FAQ states that ZIP and GZ email attachments are rejected. The deadline is 15 January 2027 at 23:59 Berlin time, based on receipt. [Official rules and form](https://www.berlin.de/moderne-verwaltung/e-government/open-data-wettbewerb-1730431.php)
