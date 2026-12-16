# Changelog

## 3.5.1 (2026-12-16)

- \* Forms shown in a lightbox (a Form Block opened from a button) keep their form ID, field titles and button text. Squarespace renders those forms in a separate container without the block's settings, so 3.5.0 fell back to an empty form ID, internal element IDs as field keys and "Submitting" as `form_cta`. Contact data was not affected. Found in a live check on a Squarespace demo site.
- GTM template (beta) in `template/`, and public tests with CI (`npm test`).

## 3.5.0 (2026-12-12)

Privacy and data-minimisation update (the v3.4.0 changes, shipped here for the first time) plus form abandonment tracking. Every change is config-controlled: `payload: 'full'` + `failedPayload: 'full'` + `piiMode: 'plain'` + `trackAbandon: false` reproduce the 3.3.0 payload apart from the fixes marked *.

- `event` is the first key in every push
- `piiMode`: `'plain'` (default, as before), `'hashed'` (email and phone only as `ec_email_sha256` / `ec_phone_sha256`, with `hashWaitMs` so an instant submit still gets its hash) or `'none'` (no contact data)
- `rawFields` accepts an array of field titles as an allowlist
- `formNameField` (default `'form_name'`): a Hidden field pushed as `form_name` and never classified as contact data
- `failedPayload: 'minimal'` (default): failed events carry no contact data, hashes or raw fields; `ec_failed_fields` (names only) and `ec_failed_field_count` stay
- `payload: 'lean'` (default): no `ec_attribution` object, `ec_first_landing`, `ec_first_referrer`, `ec_first_ts`, `ec_time_to_submit_ms` or `form_url`, no blank keys; `ec_tracker_version` and `ec_dedupe_basis` only with `debug: true`
- Stale-key reset: keys from an earlier push that the new event does not set are cleared first
- In `'hashed'` and `'none'` mode the thank-you recovery copy holds no plain contact data and lives in sessionStorage only
- New `squarespace_form_abandon` event: a started form left unsubmitted (`pagehide`, tab hidden, SPA route change), with `ec_abandon_stage`, `ec_abandon_field`, `ec_fields_completed`, `ec_fields_total` and `ec_time_on_form_s`. Never carries what was typed. `trackAbandon` and `abandonOnHidden` options
- A success after the visitor came back to a hidden tab carries `ec_resumed: true`, on the form page and on a thank-you page after a redirect
- Heartbeat adds `ec_pii_mode` and `ec_abandon`; `status()` lists the new options and per-form abandon state
- \* Success now waits for `/api/form/SaveFormSubmission`. Squarespace first requests `/api/form/FormSubmissionKey`, and 3.3.0 counted that 2xx response as the lead, even when the save that follows was rejected
- \* A success never borrows another form's stored data: the stored copy is only used when it belongs to the same form, otherwise the form's own minimal payload is pushed (K1)
- \* A thank-you page only recalls a form that was actually submitted, not one that was only typed into (K1)
- \* Lean mode always drops `form_url` (K2)
- \* `ec_resumed` travels in the stored record, so a thank-you page success keeps it (K4)
- \* API key, secret, access or auth token, CSRF and nonce fields are always stripped
- \* Hidden inputs are never used as name or address values
- \* With PII consent denied, the name and address keys are stripped too (3.3.0 stripped only email and phone)
- \* `form_cta` is the form's button text. 3.3.0 read the label at save time, which Squarespace has changed to "Submitting" (found in a live test on a real Squarespace form)
- \* A dropdown left on its placeholder ("Select an option") no longer counts as a filled field or a raw field value
- \* `ec_failed_fields` lists the failed fields by title, once each. 3.3.0 listed element IDs, twice per field, plus the form-level error
- Not affected: K3 (Squarespace does not reset the form before its success signal, and unchecked choices were already skipped)

## Name field fix (2026-11-06)

A Squarespace Name field keyed its parts as "Name First" and "Name Last", which the classifier did not recognise, so `ec_first_name` and `ec_last_name` came through empty on a real form. They are now keyed "Name First Name" and "Name Last Name". Found in a browser test on a live Squarespace form, with the submission request stubbed so no lead was sent.

## 3.3.0 (2026-10-28)

First public standalone Squarespace release, cut from the universal tracker v3.3.0. The shared core and the Squarespace handler match the universal build.

- `squarespace_form_success` and `squarespace_form_failed` events, plus `ec_form_interaction` and `ec_tracker_initialized`
- `ec_event_id` and `ec_detection_method` on every event
- Consent gate (Consent Mode v2, OneTrust, Cookiebot, `EC_FORM_CONSENT_CHECK`) with queue and replay
- PII redaction, optional SHA-256 hashing, always-redacted sensitive field names
- 5-minute dedupe ledger
- First and last touch attribution with click IDs
- E.164 phone normalization with `defaultCountryCode` and `countryCodeField`
- `strictSuccess` option, failure diagnostics, SPA route handling
- GTM paste-ready file with production defaults (`debug: false`, `rawFields: false`) and a raw `.js` whose defaults never override a site's own config
