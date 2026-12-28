# Competition release ledger

Rollback 8d2ecbef36f3d9551de397411817f7969762fe07, legacy 5a9841750d9d38. No changes to main.
A baseline commands and hashes in evidence/base.log, clean private reconstruction in evidence/raw.log. Original screenshots retained locally. Data dependencies: probe/fetch → schedule → geo/context/input → walk → pilot selection → baseline → scenarios/trace/export (rank/freeze/replay/check_destinations) → package → Vite → QA.
B–D precommitted comparison: BVG 700, all names, same route, direction, calls and permissions. Copy earlier trip, all full minutes in 16–40 minute gaps with 240 seconds each side. Order by objective, Access then Reach, centre distance, earlier time, ID. All speed × threshold combinations, other factors singly. Earlier window tests early commuters. Fixed Tuesday cohort within Tuesday, independent Thursday cohort.
E after benchmark use first distinct line winner of each Tuesday objective, deduplicate identical proposals. All valid origins, 24 starts and 120 starts for Access winner. No selection by destination outcome.
H predeclare 36 scheduled public stop comparisons: sorted districts, nearest usable platform to each of three sampled residential area centres per district, alternating dates, 07:00, next legal departure and arrival at next legal drop. Independent extraction from published raw VBB timetable. Same platform, zero walk. Targets ≥30, median absolute error ≤180s, ≥90% within 480s, no unexplained threshold flips. This isolates timetable errors. Separate door-to-door checks needed.
G–K, rights, owner fieldwork, public deployment and approval open. Fail closed.

Second validation, declared before running the independent router. Reuse all 36 fixed public platforms and service dates in timetable.csv. From the platform itself at 07:00, permit a direct walk or a ride from that platform, then up to two transfers, to any of the 34 OSZ by 08:00. Compare earliest arrival and the full set of reachable school codes against a separate Python round scan, independently reading the public feed, using the same model walking graph, restrictions and conservative station-pair floors. Include unreachable cases in the report but exclude them from arrival deviations. Same acceptance targets as above. No substitution for independent street observations.

## Local release assessment

| Phase | Status | Evidence |
|---|---|---|
| A · Baseline | PASS | Original SHA and byte-identical frozen rebuild in the baseline logs. |
| B · Exact objectives | PASS | Synthetic oracle, four metrics and independent bitset replay. |
| C · Candidate scope | PASS | Audited schedule-based eligibility and 63,514 date-specific candidates. |
| D · Robustness | PASS | 26 date and assumption combinations, plus exact equity and running-time overhead comparisons. |
| E · Destinations | PASS | Four full-network reroutes and a one-minute check. |
| F · Feasibility screen | PASS | Schedule spacing screens and a shareable proposal brief. Operating feasibility remains outside the dataset. |
| G · Data | PASS WITH LIMITS | Locked files, hashes, source terms, coverage and spatial sensitivity. Exact original retrieval timestamps are unavailable. |
| H · Validation | PASS WITH LIMITS | 36 independent timetable cases and an independent 36-case routing comparison using the same source. Owner field visits declined. No independent live service observations. |
| I · Reproducibility | LOCAL PASS | Raw rebuild reproduced v2 output hashes. Public CI workflow added. The remote run and live build await publication approval. |
| J · Narrative and interface | PASS | Bilingual objectives, policy limits, numeric comparison views and preserved atlas. |
| K · Accessibility and performance | LOCAL PASS WITH LIMITS | Production Chromium integration at six widths, axe checks, keyboard, touch emulation and zoom. No screen-reader audit or physical mobile-device test. |
| Publication and submission | ON HOLD | Local release only. The owner requested to defer competition submission. |

## Publication decision

The local results and package are ready for review. Competition submission remains on hold. Gate 1 still requires owner verification and the public candidate URLs. Gate 5 requires an authorized deployment and remote CI confirmation. Verified arithmetic and timetable checks satisfy the local portions of gates 2 and 3. Gate 4 has local Chromium evidence with the limitations above.

## Self-assessment against the jury rubric

| Criterion | Assessment | Remaining limit |
|---|---|---|
| Relevance | 4/5. Different reach, deadline and service-time leaders support a planning discussion. | Operating review and field observations would improve confidence. |
| Data and transparency | 4/5. Six official sources, full-source lock and independent public replay. | The original raw files are retained privately. The independent routers use the same timetable. |
| Creativity | 5/5. Multi-objective ranking and a citywide comparison of extra trips with different school outcomes. | The case covers one extra trip over two weekday mornings. |
| Clarity and access | 4/5. Two languages, map and numeric alternatives, responsive interaction and documented limitations. | Physical mobile devices and assistive technology remain unverified. |
| Technical reuse | 4/5. Static source and data archives with an exact independent replay. | Remote checks and candidate deployment are pending. |

Weighted self-assessment 84/100. This is a local assessment, separate from the competition's eligibility decision and jury scoring.

## Predeployment re-audit

The follow-up audit supersedes the earlier candidate assessment where they differ. It adds full frozen-feed reconciliation, independent legality checks on every published trace, an obstacle sensitivity, a cross-day data contract check and WebKit emulation. The official entry form is prepared as a draft with owner details and live URLs open. Physical field observations are explicitly excluded. [Adversarial audit](adversarial-audit.md) · [Deployment handoff](deployment.md) · [Submission review](submission/Release_Evidence.md)
