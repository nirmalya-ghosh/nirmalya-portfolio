# Analytics V2 | private reporting operations

This branch adds reporting tools only. Do not merge to enable tracking. Every production observer, notification and scheduling change is intentionally absent. The private Sheet is an independent snapshot. Its Settings tab changes the reporting population within that snapshot. It does not query Supabase on recalculation.

## Compatibility matrix

| Brief | Implementation | Boundary or verification |
|---|---|---|
|1 Preservation|All code under reporting/v2|No application, database, existing schedule, mail, authentication, CSS or SEO diff.|
|2 Baseline|Restricted Drive copies, local DPAPI backup, private manifest|The connector exposes tab properties and chart metadata but cannot enumerate Apps Script triggers or all historical protections. The backup covers the authorised reporting projection, not unrelated database tables.|
|3 Audit|model.py and tests.py, Quality tab|The setup pair must match exactly. The isolated four-row example is a test only. Current data takes precedence.|
|4 Pipeline|pipeline.py, model.py, publish.py|Local SQLite commit, fixed-key Sheets patch and full source scans. Membership changes require a new staged import, never an in-place row shuffle.|
|5 Owner|Reuse /owner and existing owner-device APIs, private overlay|Existing signed 365-day cookie, independent sign-out, exclusion by registration or verified session. Network similarity stays uncertain. No owner evidence invented.|
|6 Measurement|observer.mjs, pipeline.shadow and claim|Off. No automatic event submission. Collection needs an approved server gate and UI integration. No end-to-end enhanced collector.|
|7 Workbook|build.py plus native.mjs and native provisioning|18 tabs. The private recovery copy preserves native-only enhancements including the review overlay and application validation. A new XLSX import alone does not recreate every native element.|
|8 Metrics|model.py, build.py, Settings, Filtered Data|Partial score, available coverage only. Scope formulas and raw ledgers are separate.|
|9 Weekly|Dashboard 40–46, observer.weekly|Fixed seven-day snapshot. Optional selector can only reorder verified lines. No model configured, automatic jobs disabled.|
|10 QA|tests.py, visual.mjs, existing repository suites|No live mail, forms, real authentication or destructive operations tested.|
|11 Release|Branch and private companion only|No production cutover. Use the protected recovery copy for an isolated restore.|

## Existing integration map

CookieConsent stores separate analytics consent. PortfolioProvider checks the no-store auth session. VisitTracker and ClarityAnalytics gate themselves on the result. The tracker uses a 30-minute inactivity boundary including exact equality, Web Locks, local storage and focus leases. Visible time pauses after 60 seconds idle. The insights route checks consent, authentication, registration, origin and traffic. New ng_sessions rows are cumulative. Their history carries individual actions and views. Do not add totals to embedded event deltas. The legacy visit rows contain deltas, including flushes called summary. A historical summary alone is not a completed visit. Confirmed cases are eligible only when supported by evidence. A matching sheet and DB session is represented once.

The existing analytics worker runs on the configured five-minute GitHub schedule. It calls ng_tick and ng_claim. Its mail and Sheets jobs and the immediate contact path are untouched. A historical mail lock is not proof of delivery. The original spreadsheet writer still targets Sessions. V2 has no notification sender. Source-only changes, possible owner activity and unknown classifications remain distinguishable. Legacy dashboard totals and emails may differ from V2.

## Private workspace and manual refresh

Use Python 3.12 with requirements.txt, Node 24 and Chrome. Keep V2_HOME in a user-only directory outside Git. Use a different destination account credential for writes and scope it to the companion alone. Never place credentials in the workbook, shell history, command output or repository. The local snapshot adapter reads snapshot.json and projects.json plus a private random salt. Preserve the salt for stable one-way browser and session keys. If it is unavailable, do not join by displayed browser prefix.

1. Confirm owner-only access, authorised source credentials, storage restrictions and any outstanding deletion requests. Stop if a record requires privacy review. Never restore a deleted visitor from a spreadsheet.
2. For an existing authorised local projection run `python reporting/v2/pipeline.py`. Identical source content reuses the existing revision. For a new read-only pull the staged command is `python reporting/v2/pipeline.py --refresh`. It requires V2_REPORTING, SOURCE_ID, V2_READ_TOKEN, SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY. Use restricted server credentials only. Pulls are full reconciliations. Source headers are matched against model.HEAD. AU is skipped. Schema drift aborts before local promotion.
3. Review the new local file and compare daily counts, distinct IDs, coverage, fixture and exclusions. Verify both sources at a common cutoff manually when arrivals are in flight. No distributed transaction across Drive and Supabase is assumed. Check private.sqlite log for state and elapsed seconds. Failures keep the previous pointer. Retry after fixing the reported dependency.
4. Do not publish automatically. The proposed writer additionally requires V2_PUBLISH, V2_WRITE_TOKEN and COMPANION_ID. publish.py checks ownership and stable keys, refuses changed layouts, and sends a single guarded batch for compatible data columns. It cannot refresh all static cohort, attribution or diagnostic projections. Do not activate without a private rehearsal. For changed membership regenerate an isolated private workbook, reapply native enhancements, compare all keys, preserve application inputs and review history, then separately approve the new link. Never send a V2 batch to the original ID.
5. No triggers are installed. An optional future daily full refresh at 06:00 IST should run in one private worker only after checking account quotas, authenticating scoped credentials and validating a complete staged revision. Keep partial results private. Do not put credentials in client code. V2_FINALISER enables local shadow entries only. Dispatch has no implementation. No new paid service is needed.

## Owner operations

- Sign in at /owner separately on each browser. Complete Google and passkey verification. Use Trusted Devices to register, renew, rename or revoke a profile. Test the signed device and eligibility in the existing private Data Quality panel. Do not infer identity on another browser or network.
- In 18 Settings select a period, dimensions and population. B18 and B19 are inclusive custom dates. Set B20 to Yes to bypass filters and restore the eligible-only baseline. Set it back to No to reuse saved choices. The display clock is the fixed cutoff in D6. Freshness uses NOW only for lag.
- In 09 Acquisition enter lowercase alphanumerics, underscores or hyphens in A:C. Manual company fields and notes stay private. Generated links require all three codes. Template companies are blank examples. No campaign demonstrates an employer's identity.
- In 15 Data Quality, inspect evidence first. Append decisions in rows 50–89 using a unique decision key, pseudonymous session key, reviewer alias, evidence, reason, effective timestamp and action. Restore references the preceding exclusion key. Never overwrite an earlier row. The last valid appended action controls scope. Restore returns to the original class. An exclusion never grants owner access. The log is an owner-managed spreadsheet, not tamper-proof. Base evidence and the fixed weekly note remain unchanged.
- To roll back, leave all flags off. Stop only any separately approved V2 scheduler. Use `python reporting/v2/pipeline.py --restore REVISION` for a validated local revision. For Sheets, copy the restricted recovery file into an isolated destination and compare new notes and decisions by key before switching references. Never overwrite either live source. No production rollback is required.

## Metric and visual contract

Sessions A:AW correspond to HEAD. Reserved sensitive or unavailable fields are blank or redacted. AX:BZ correspond to EXT. CA:CK are milestone evidence, CL and CM are score and band. The default weights total 100. Missing exposure cannot prove an absence of interest. Visible activity is a lower-bound proxy. The existing copy signal cannot prove a specific button. Class is distinct from disposition. In Filtered Data D and E are current and previous membership. F:G mark distinct recognised browsers. H:J are return indicators. K:AA hold volume and action flags. AB:AS hold dimensions. AT is the filter predicate, AU the base disposition, AV the effective overlay in the provisioned workbook.

Daily ranges use IST session start. Start is inclusive and end exclusive. The previous window has equal elapsed length. Visitors count distinct resolved browser keys. Returning visitors need a verified earlier eligible session. Sessions without visitor resolution remain independent. Page views count start and page events. Active seconds sum deltas or use the modern snapshot once, capped at elapsed. Durations are divided by 86400 for time formats. Depth is divided by 100 once. Unknown country stays outside international share. Short rate uses confirmed finalised measurable sessions under 15 seconds. A click is not a completed file transfer. The primary project association uses the most recent earlier detail route by receipt time. Ties without ordering evidence are unverified. Generic GitHub clicks never become project-specific CTR. Source ledgers retain all rows. Historical retention and some cohort fields use the full eligible baseline. Tables with In scope expose the filter flag rather than hiding evidence.

Visual inventory: visitor area, session line, return doughnut, source sparklines, country bars, device doughnut, browser bars, weekday/hour heatmap, calendar heatmap, project bars, tier columns, download line with measured count, funnel cell bars, engagement scatter, exclusion columns, duration bins, campaign bars and enquiry/share combo. Cell visuals replace map pins and unsupported native charts. The native charts are independently read back. No new public dashboard exists.

## Reproduction checks

Run npm run lint, npx tsc --noEmit, npm run build, the four Node suites in tests, python reporting/v2/tests.py and python reporting/v2/build.py. With the isolated built app on port 3476 run node reporting/v2/visual.mjs baseline and repeat with candidate. Browser APIs are intercepted. Compare fixed-time reduced-motion captures at all five widths. No screenshots belong in Git.

The scale check times synthetic deduplication and grouping only. It is not a 10,000-row Sheets benchmark. Unverified items include provider quotas, Apps Script triggers, live permission changes, encryption key recovery on another machine, all combinations of filters, exact CTA exposure, real passkeys, live delivery, full spreadsheet pagination and unattended publishing. Preserve the last verified companion until these dependencies are resolved.
