// Squarespace listener jsdom tests (Step 3 of the rollout, 80 checks). Run: npm test
// Compares the current build (../squarespace-form-tracker.gtm.html) with the v3.3.0
// baseline in fixtures/. A small stand-in for the Squarespace form runtime is bound
// before the listener loads: it POSTs /api/form/FormSubmissionKey, then
// /api/form/SaveFormSubmission, then renders the message, field errors or a redirect.
const fs = require('fs');
const VERSION = (require('fs').readFileSync(require('path').join(__dirname, '..', 'squarespace-form-tracker.js'), 'utf8').match(/_ec_squarespace_tracker_version="([^"]+)"/) || [])[1];
const path = require('path');
const crypto = require('crypto');
const { JSDOM } = require('jsdom');
const runAbandonTests = require('./abandon-tests.js');

const body = (f) => { const s = fs.readFileSync(f, 'utf8'); return s.slice(s.indexOf('<script>') + 8, s.lastIndexOf('</script>')); };
const BODY = {
  '330': body(path.join(__dirname, 'fixtures', 'squarespace-form-tracker-v3.3.0.gtm.html')),
  '350': body(path.join(__dirname, '..', 'squarespace-form-tracker.gtm.html')),
};
for (const k of Object.keys(BODY)) BODY[k] = BODY[k].replace('window.EC_FORM_CONFIG = {', 'window.EC_FORM_CONFIG = window.EC_FORM_CONFIG || {');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');

let pass = 0, fail = 0;
function check(name, ok, info) {
  if (ok) { pass++; console.log('PASS', name); }
  else { fail++; console.log('FAIL', name, info !== undefined ? JSON.stringify(info).slice(0, 900) : ''); }
}

const V = { first: 'Janet', last: 'Tester', email: 'Janet.Tester@Example.com', phone: '(555) 201-3344', service: 'Roofing', message: 'Need a quote for the porch' };
const KEY = { first: 'Name First Name', last: 'Name Last Name', email: 'Email', phone: 'Phone', service: 'Service', message: 'Message' };

function block(n, o) {
  const id = 'F' + n;
  const fields = [];
  const inputs = [];
  if (!o.noName) {
    fields.push({ id: `name-y${n}1`, title: 'Name', type: 'name' });
    inputs.push(`<div class="form-item"><input id="name-y${n}1-fname-field" type="text" autocomplete="given-name"><input id="name-y${n}1-lname-field" type="text" autocomplete="family-name"></div>`);
  }
  fields.push({ id: `email-y${n}2`, title: 'Email', type: 'email' });
  inputs.push(`<div class="form-item"><input id="email-y${n}2-field" type="email" autocomplete="email"></div>`);
  fields.push({ id: `phone-y${n}3`, title: 'Phone', type: 'phone' });
  inputs.push(`<div class="form-item"><input id="phone-y${n}3-field" type="tel" autocomplete="tel"></div>`);
  fields.push({ id: `select-y${n}4`, title: 'Service', type: 'select' });
  inputs.push(`<div class="form-item"><select id="select-y${n}4-field"><option value="Select an option" disabled hidden selected>Select an option</option><option>Roofing</option><option>Siding</option></select></div>`);
  fields.push({ id: `textarea-y${n}5`, title: 'Message', type: 'textarea' });
  inputs.push(`<div class="form-item"><textarea id="textarea-y${n}5-field"></textarea></div>`);
  if (o.apiKey) { inputs.push('<div class="form-item"><input type="text" name="api_key" id="apikey-y' + n + '" value=""></div>'); }
  if (!o.noFormName) {
    fields.push({ id: `hidden-y${n}6`, title: 'form_name', type: 'hidden' });
    inputs.push(`<input type="hidden" id="hidden-y${n}6-field" name="SQF_FORM_NAME" value="quote_request">`);
  }
  inputs.push('<div aria-hidden="true" style="position:absolute;left:-9999px"><input type="text" name="hp' + n + '" tabindex="-1" autocomplete="new-password"></div>');
  const ctx = { formId: id, formFields: fields, formSubmitButtonText: 'Send', successRedirect: o.inline ? '' : '/thank-you' };
  return `<div class="sqs-block form-block sqs-block-form" data-website-component-id="blk${n}" id="block-blk${n}"><div class="sqs-block-content">
<script type="application/json" class="sqs-form-block-context">${JSON.stringify(ctx)}</script>
<div class="form-wrapper"><form class="react-form-contents" novalidate>${inputs.join('')}
<button type="submit" class="form-submit-button"><span class="form-submit-button-label">Send</span></button></form>
<div class="sqs-form-block-submission-html" id="form-submission-html-${id}" data-submission-html=""></div></div></div></div>`;
}

// The runtime stand-in: XHR + submit handler, bound before the listener.
function installRuntime(w) {
  const routes = { key: 200, save: 200 };
  w.__sqs = { routes, posts: [] };
  class FakeXHR extends w.EventTarget {
    open(m, u) { this.method = m; this.url = u; this.status = 0; }
    setRequestHeader() {}
    send(body) {
      const xhr = this;
      w.__sqs.posts.push({ url: xhr.url, body });
      setTimeout(() => {
        xhr.status = /FormSubmissionKey/.test(xhr.url) ? routes.key : routes.save;
        xhr.responseText = /FormSubmissionKey/.test(xhr.url) ? '{"key":"k1"}' : (xhr.status < 300 ? '{}' : '{"errors":{"email":"invalid"}}');
        if (typeof xhr.onloadend === 'function') xhr.onloadend();
        xhr.dispatchEvent(new w.Event('loadend'));
      }, routes.delay || 5);
    }
  }
  w.XMLHttpRequest = FakeXHR;
  function post(url, body) {
    return new Promise((res) => {
      const x = new w.XMLHttpRequest(); x.open('POST', url);
      x.onloadend = () => { if (w.__sqs.clearOnSave && /Save/.test(url)) w.__sqs.clearOnSave(); res(x); };
      x.send(body);
    });
  }
  // Squarespace's own submit handling (React root sits above the form, so it runs after a form-level listener)
  w.document.addEventListener('submit', async (e) => {
    e.preventDefault();
    const form = e.target;
    const lbl = form.querySelector('.form-submit-button-label'); if (lbl) lbl.textContent = 'Submitting';
    const ctxEl = form.closest('.sqs-block-form').querySelector('script.sqs-form-block-context') || w.document.querySelector('script.sqs-form-block-context');
    const ctx = JSON.parse(ctxEl.textContent);
    const bad = w.__sqs.invalid || [];
    if (bad.length) {
      bad.forEach((el) => { el.setAttribute('aria-invalid', 'true'); const d = w.document.createElement('div'); d.className = 'field-error'; d.textContent = 'Required'; el.parentNode.appendChild(d); });
      return;
    }
    const k = await post('/api/form/FormSubmissionKey', undefined);
    if (w.__sqs.stopAfterKey) return;
    const s = await post('/api/form/SaveFormSubmission', JSON.stringify({ key: 'k1', formId: ctx.formId, form: '{}' }));
    if (s.status >= 300) {
      const em = form.querySelector('input[type="email"]'); em.setAttribute('aria-invalid', 'true');
      return;
    }
    if (ctx.successRedirect) { w.__sqs.redirected = ctx.successRedirect; return; }
    const sub = w.document.getElementById('form-submission-html-' + ctx.formId);
    sub.setAttribute('data-submission-html', '<p>Thanks</p>'); sub.innerHTML = '<p>Thanks</p>';
  });
}

async function makeDom(ver, cfg, opts) {
  opts = opts || {};
  const n = opts.twoForms ? 2 : 1;
  let html = '<!doctype html><html><head></head><body><main>';
  for (let i = 1; i <= n; i++) html += block(i, opts);
  html += '</main></body></html>';
  const dom = new JSDOM(html, { url: opts.url || 'https://example.com/contact', runScripts: 'outside-only', pretendToBeVisual: true });
  const w = dom.window;
  if (opts.lightbox) {
    // Squarespace renders a lightbox form in its own container, without the context script
    const f = w.document.querySelector('.sqs-block-form form');
    const lb = w.document.createElement('div');
    lb.className = 'sqs-block-form sqs-block-form-lightbox';
    lb.appendChild(f);
    w.document.body.appendChild(lb);
  }
  Object.defineProperty(w, 'crypto', { value: crypto.webcrypto, configurable: true });
  w.TextEncoder = TextEncoder;
  if (opts.storage) {
    if (opts.storage.local) w.localStorage.setItem('ec_squarespace_form_data', opts.storage.local);
    if (opts.storage.session) w.sessionStorage.setItem('ec_squarespace_form_data', opts.storage.session);
  }
  w.dataLayer = [];
  w.EC_FORM_CONFIG = JSON.parse(JSON.stringify(cfg));
  const consent = opts.consent;
  w.EC_FORM_CONSENT_CHECK = function () { return consent ? consent : true; };
  installRuntime(w);
  w.eval(BODY[ver]);
  await sleep(30);
  return dom;
}

const el = (w, name, form) => {
  const root = form || w.document.querySelector('form');
  const map = { first: '[id$="-fname-field"]', last: '[id$="-lname-field"]', email: 'input[type="email"]', phone: 'input[type="tel"]', service: 'select', message: 'textarea', api: 'input[name="api_key"]' };
  return root.querySelector(map[name]);
};
async function fill(w, names, form) {
  for (const nm of names) {
    const e = el(w, nm, form);
    e.dispatchEvent(new w.FocusEvent('focusin', { bubbles: true }));
    e.value = nm === 'api' ? 'sk_live_ABCDEF' : V[nm];
    e.dispatchEvent(new w.Event('input', { bubbles: true }));
    e.dispatchEvent(new w.Event('change', { bubbles: true }));
    e.dispatchEvent(new w.Event('blur'));
  }
  await sleep(5);
}
function focus(w, name, form) { el(w, name, form).dispatchEvent(new w.FocusEvent('focusin', { bubbles: true })); }
function clickSubmit(w, form) {
  const f = form || w.document.querySelector('form');
  const b = f.querySelector('button[type="submit"]');
  b.click(); // jsdom runs the button's activation behaviour: click, then one submit event
}
async function submitSuccess(w, form) { w.__sqs.invalid = []; clickSubmit(w, form); await sleep(60); }
async function submitPending(w, form) { w.__sqs.invalid = []; w.__sqs.stopAfterKey = true; w.__sqs.routes.delay = 600000; clickSubmit(w, form); await sleep(30); }
async function submitError(w, names, form) { w.__sqs.invalid = names.map((n) => el(w, n, form)); clickSubmit(w, form); await sleep(40); w.__sqs.invalid = []; }
const ev = (w, name) => w.dataLayer.filter((e) => e && e.event === name);
const S = (w) => ev(w, 'squarespace_form_success');
const F = (w) => ev(w, 'squarespace_form_failed');
const status = (w) => w._ecFormTrackers.squarespace.status();
const ALL = ['first', 'last', 'email', 'phone', 'service', 'message'];
const BASE = { debug: false, hashPii: false, rawFields: false, defaultCountryCode: '1' };
const C = (x) => Object.assign({}, BASE, x || {});
const COMPAT = { payload: 'full', failedPayload: 'full', piiMode: 'plain', trackAbandon: false };
const PII_RE = /janet|tester|555|201-?3344|15552013344|porch/i;
const strip = (o) => { const c = JSON.parse(JSON.stringify(o || {})); ['ec_event_id', 'ec_time_to_submit_s', 'ec_time_to_submit_ms', 'ec_fast_submit', 'ec_first_ts', 'ec_attribution'].forEach((k) => delete c[k]); return c; };
const sorted = (o) => { const out = {}; Object.keys(o).sort().forEach((k) => out[k] = o[k]); return out; };

(async () => {
  console.log('== Step 0 baseline: old build');
  {
    const d = await makeDom('330', C({ rawFields: true }), {}); const w = d.window;
    await fill(w, ALL); await submitSuccess(w);
    console.log('   old success:', JSON.stringify(S(w)[0]));
    const d2 = await makeDom('330', C(), { inline: true }); const w2 = d2.window;
    await fill(w2, ALL); w2.__sqs.stopAfterKey = true; w2.__sqs.invalid = []; clickSubmit(w2); await sleep(40);
    check('0 old: success fires on the FormSubmissionKey response alone', S(w2).length === 1 && w2.__sqs.posts.length === 1, {s: S(w2).length, posts: w2.__sqs.posts});
  }

  console.log('== 1 compat');
  {
    const run = async (ver, cfg) => { const d = await makeDom(ver, C(Object.assign({ rawFields: true }, cfg)), { apiKey: true, inline: true }); const w = d.window; await fill(w, ALL.concat(['api'])); await sleep(100); await submitSuccess(w); return S(w)[0]; };
    const o = await run('330', {}), n = await run('350', COMPAT);
    const a = strip(o), b = strip(n);
    const diff = Object.keys(Object.assign({}, a, b)).filter((k) => JSON.stringify(a[k]) !== JSON.stringify(b[k]));
    console.log('   diff keys:', diff, '\n   old raw:', JSON.stringify(a.ec_raw_fields), '\n   new raw:', JSON.stringify(b.ec_raw_fields));
    const rawOld = Object.assign({}, a.ec_raw_fields); delete rawOld.api_key;
    const rawNew = Object.assign({}, b.ec_raw_fields); delete rawNew.form_name;
    check('1 compat: only intended differences (version, form_name, api_key stripped)', diff.every((k) => ['ec_tracker_version', 'form_name', 'ec_raw_fields', 'form_cta'].includes(k)) && a.form_cta === 'Submitting' && b.form_cta === 'Send' && JSON.stringify(rawOld) === JSON.stringify(rawNew) && a.ec_raw_fields.api_key && !b.ec_raw_fields.api_key, diff);
    check('1 compat: detection confirmation_event and form_url kept in full mode', n.ec_detection_method === 'confirmation_event' && n.form_url === 'https://example.com/contact' && o.ec_detection_method === n.ec_detection_method);
    check('2 event first (new); old had it later', Object.keys(n)[0] === 'event' && Object.keys(o)[0] !== 'event', [Object.keys(o).slice(0, 3)]);
  }

  console.log('== 3 lean default');
  {
    const d = await makeDom('350', C(), { url: 'https://example.com/contact?utm_source=google&utm_medium=cpc&gclid=abc123' }); const w = d.window;
    await fill(w, ALL);
    w.history.replaceState({}, '', '/contact');
    await submitSuccess(w);
    const p = S(w)[0];
    console.log('   lean success:', JSON.stringify(p));
    check('3 lean keeps form_id, form_cta, form_position, detection, compact attribution', p && p.form_id === 'F1' && p.form_cta === 'Send' && p.form_position === 'top' && p.ec_detection_method === 'confirmation_event' && p.ec_first_source === 'google' && p.ec_click_id === 'abc123');
    check('3 lean drops ec_attribution, form_url (after URL change), blanks, ec_time_to_submit_ms, version', p && !('ec_attribution' in p) && !('form_url' in p) && !('ec_time_to_submit_ms' in p) && !('ec_tracker_version' in p) && Object.keys(p).every((k) => p[k] !== '' && p[k] !== null));
    check('3 form_cta is the button text, not the busy label', p && p.form_cta === 'Send', p && p.form_cta);
    check('3 placeholder dropdown is not a value', p && !(p.ec_raw_fields && p.ec_raw_fields.Service));
    check('3 plain contact keys present by default', p && p.ec_email === 'janet.tester@example.com' && p.ec_phone === '+15552013344' && p.ec_first_name === 'Janet');
    check('11 form_name from the hidden field', p && p.form_name === 'quote_request');
    check('6 plain mode writes the localStorage recovery copy', !!w.localStorage.getItem('ec_squarespace_form_data'));
  }

  console.log('== 4 hashed');
  {
    const d = await makeDom('350', C({ piiMode: 'hashed', rawFields: ['Service'] }), { inline: true }); const w = d.window;
    await fill(w, ALL); await sleep(100); await submitSuccess(w);
    const p = S(w)[0];
    const dl = JSON.stringify(w.dataLayer);
    check('4 hashed: no plain PII anywhere in the dataLayer', !PII_RE.test(dl) && !/ec_email"|ec_phone"|ec_name"/.test(dl), p);
    check('4 hashed: email hash = sha256(normalised email)', p && p.ec_email_sha256 === sha('janet.tester@example.com') && p.ec_phone_sha256 === sha('+15552013344'));
    check('4 hashed: allowlist exact', p && JSON.stringify(Object.keys(p.ec_raw_fields || {})) === '["Service"]');
    check('4 hashed: nothing in localStorage', !w.localStorage.getItem('ec_squarespace_form_data'));
    const ss = w.sessionStorage.getItem('ec_squarespace_form_data') || '';
    check('4 hashed: sessionStorage copy has no PII but has _hashes', ss && !PII_RE.test(ss) && /_hashes/.test(ss), ss);
  }

  console.log('== 5 failed events');
  for (const extra of [{}, { piiMode: 'hashed' }, { failedPayload: 'full' }]) {
    const d = await makeDom('350', C(extra), {}); const w = d.window;
    await fill(w, ['first', 'email']); await sleep(60); await submitError(w, ['phone']);
    const p = F(w)[0]; const tag = JSON.stringify(extra);
    if (extra.failedPayload === 'full') { check('5 failedPayload full restores the email', p && p.ec_email === 'janet.tester@example.com', p); continue; }
    check(`5 ${tag} failed: event first, no contact data/hashes/raw`, p && Object.keys(p)[0] === 'event' && !/ec_email|ec_phone|ec_name|ec_first_name|_sha256|ec_raw_fields/.test(Object.keys(p).join(',')), p);
    if (!extra.piiMode) check('5 failed fields are field titles, once each', p && JSON.stringify(p.ec_failed_fields) === '["Phone"]' && p.ec_failed_field_count === 1, p && p.ec_failed_fields);
    check(`5 ${tag} failed: fields, count, detection kept`, p && Array.isArray(p.ec_failed_fields) && p.ec_failed_fields.length >= 1 && p.ec_failed_field_count >= 1 && p.ec_detection_method === 'error_class', p);
  }

  console.log('== 7 thank-you recall (hashed + lean/full)');
  for (const payload of ['lean', 'full']) {
    const cfg = C({ piiMode: 'hashed', payload, strictSuccess: true });
    const d = await makeDom('350', cfg, {}); const w = d.window;
    await fill(w, ALL); await sleep(100); await submitPending(w);
    const rec = w.sessionStorage.getItem('ec_squarespace_form_data');
    const t = await makeDom('350', cfg, { url: 'https://example.com/thank-you', storage: { session: rec } }); const tw = t.window;
    const p = S(tw)[0];
    check(`7 [${payload}] thank-you: stored_recall with hash, no PII`, p && p.ec_detection_method === 'stored_recall' && p.ec_email_sha256 === sha('janet.tester@example.com') && !PII_RE.test(JSON.stringify(tw.dataLayer)), p);
    check(`7 [${payload}] form_url ${payload === 'lean' ? 'not ' : ''}pushed`, p && (payload === 'lean' ? !('form_url' in p) : p.form_url === 'https://example.com/contact'), p && p.form_url);
  }

  console.log('== 7b K1');
  for (const ver of ['330', '350']) {
    const d = await makeDom(ver, C({ payload: 'full' }), { twoForms: true, inline: true }); const w = d.window;
    const forms = w.document.querySelectorAll('form');
    w.__sqs.routes.delay = 80;
    forms[1].querySelector('select').selectedIndex = -1;      // no option at all, so 3.3.0 also sees an empty form
    w.__sqs.invalid = []; clickSubmit(w, forms[1]);          // form B, all fields empty
    await sleep(10); await fill(w, ALL, forms[0]);            // A typed into while B's request runs
    await sleep(250);
    const p = S(w)[0];
    if (ver === '330') check('7b baseline: old build credits B\'s success with A\'s data', p && p.form_id === 'F1' && !!p.ec_email, p);
    else check('7b K1: B\'s success carries B\'s own form_id/index/position and none of A\'s data', p && p.form_id === 'F2' && p.form_index === 2 && p.form_position === 'footer' && !p.ec_email && !p.ec_first_name, p);
  }
  {
    // own recall still works when the runtime clears the form before the listener reads it
    const d = await makeDom('350', C(), { inline: true }); const w = d.window;
    await fill(w, ALL);
    w.__sqs.clearOnSave = () => w.document.querySelectorAll('form input, form textarea, form select').forEach((e) => { if (e.type !== 'hidden') e.value = ''; });
    await submitSuccess(w);
    const p = S(w)[0];
    check('7b own stored record used when the form is cleared before success', p && p.form_id === 'F1' && p.ec_email === 'janet.tester@example.com', p);
  }
  for (const ver of ['330', '350']) {
    const d = await makeDom(ver, C(), {}); const w = d.window;
    await fill(w, ALL);                                       // typed, never submitted
    const rec = w.localStorage.getItem('ec_squarespace_form_data');
    const t = await makeDom(ver, C(), { url: 'https://example.com/thank-you', storage: { local: rec } });
    if (ver === '330') check('7b baseline: old thank-you recall fires for a form never submitted', S(t.window).length === 1);
    else check('7b K1: thank-you recall ignores a form that was never submitted', S(t.window).length === 0);
  }

  console.log('== Squarespace: key request is not a lead');
  for (const ver of ['330', '350']) {
    const d = await makeDom(ver, C(), { inline: true }); const w = d.window;
    await fill(w, ALL); w.__sqs.routes.save = 400; await submitSuccess(w); await sleep(40);
    if (ver === '330') { check('sqs baseline: old build fires success although the save failed', S(w).length === 1); check('baseline: old form_cta reads the busy label', S(w)[0] && S(w)[0].form_cta === 'Submitting', S(w)[0] && S(w)[0].form_cta); }
    else {
      check('sqs: no success when SaveFormSubmission fails after the key', S(w).length === 0, S(w));
      check('sqs: the failed save renders a failure event instead', F(w).length === 1, F(w));
    }
  }
  {
    const d = await makeDom('350', C(), { inline: true }); const w = d.window;
    await fill(w, ALL); w.__sqs.invalid = []; clickSubmit(w); await sleep(3);
    const atKey = S(w).length; await sleep(60);
    check('sqs: success waits for the save, then fires once', S(w).length === 1, { atKey });
  }

  console.log('== 8 stale-key reset');
  {
    const d = await makeDom('350', C({ rawFields: true }), { twoForms: true, inline: true }); const w = d.window;
    const forms = w.document.querySelectorAll('form');
    await fill(w, ALL, forms[0]); await submitSuccess(w, forms[0]);
    await fill(w, ['email'], forms[1]); await submitSuccess(w, forms[1]);
    const i2 = w.dataLayer.indexOf(S(w)[1]);
    const r = w.dataLayer[i2 - 1];
    check('8 second success preceded by a reset of ec_name, ec_raw_fields, ec_phone', S(w).length === 2 && r && !r.event && 'ec_name' in r && 'ec_raw_fields' in r && 'ec_phone' in r && r.ec_name === undefined, r);
  }

  console.log('== 9 PII consent denied');
  for (const ver of ['330', '350']) {
    const d = await makeDom(ver, C({ rawFields: true }), { consent: { analytics: true, pii: false }, inline: true }); const w = d.window;
    await fill(w, ALL); await submitSuccess(w);
    const p = S(w)[0] || {};
    const leak = ['ec_name', 'ec_first_name', 'ec_last_name', 'ec_email', 'ec_phone', 'ec_raw_fields'].filter((k) => p[k]);
    if (ver === '330') check('9 baseline: old build leaks name keys with PII consent denied', leak.some((k) => /name/.test(k)), leak);
    else check('9 PII denied: no contact keys, hashes or raw fields', leak.length === 0 && p.ec_pii_redacted === true, p);
  }

  console.log('== 10 no name field + API key');
  for (const ver of ['330', '350']) {
    const d = await makeDom(ver, C(), { noName: true, apiKey: true, inline: true }); const w = d.window;
    await fill(w, ['email', 'api']); await submitSuccess(w);
    const p = S(w)[0] || {};
    console.log('   ' + ver + ' ec_name:', JSON.stringify(p.ec_name));
    if (ver === '350') check('10 ec_name not filled from the API key', !p.ec_name && !/sk_live/.test(JSON.stringify(w.dataLayer)), p);
  }

  console.log('== 12 none');
  {
    const d = await makeDom('350', C({ piiMode: 'none', hashPii: true }), { inline: true }); const w = d.window;
    await fill(w, ALL); await sleep(80); await submitSuccess(w);
    const p = S(w)[0];
    check('12 none: no contact data, no hashes', p && !/ec_email|ec_phone|ec_name|_sha256/.test(Object.keys(p).join(',')) && p.ec_pii_mode === 'none', p);
  }

  console.log('== 13 heartbeat + interaction');
  {
    const d = await makeDom('350', C({ piiMode: 'hashed' }), {}); const w = d.window;
    await sleep(1200);
    const h = ev(w, 'ec_tracker_initialized')[0];
    check('13 heartbeat: version, ec_pii_mode, ec_abandon', h && h.ec_tracker_version === VERSION && h.ec_pii_mode === 'hashed' && h.ec_abandon === true, h);
    await fill(w, ['email']);
    const it = ev(w, 'ec_form_interaction')[0];
    check('13 interaction: event first and lean', it && Object.keys(it)[0] === 'event' && !('ec_attribution' in it) && !('form_url' in it), it);
    const st = status(w);
    check('13 status: config lists the new keys', st.version === VERSION && ['piiMode', 'payload', 'failedPayload', 'formNameField', 'trackAbandon', 'abandonOnHidden', 'hashWaitMs'].every((k) => k in st.config));
  }

  console.log('== 20 K4 (thank-you page carries ec_resumed)');
  const k4 = async (ver, mode, tabSwitch) => {
    const cfg = C({ piiMode: mode, strictSuccess: true });
    const d = await makeDom(ver, cfg, {}); const w = d.window;
    await fill(w, ['first', 'email']);
    if (tabSwitch) {
      Object.defineProperty(w.document, 'visibilityState', { value: 'hidden', configurable: true }); w.document.dispatchEvent(new w.Event('visibilitychange'));
      Object.defineProperty(w.document, 'visibilityState', { value: 'visible', configurable: true }); w.document.dispatchEvent(new w.Event('visibilitychange'));
    }
    await fill(w, ALL); await sleep(80); await submitPending(w);
    const storage = { local: w.localStorage.getItem('ec_squarespace_form_data'), session: w.sessionStorage.getItem('ec_squarespace_form_data') };
    const t = await makeDom(ver, cfg, { url: 'https://example.com/thank-you', storage });
    return S(t.window)[0];
  };
  for (const mode of ['plain', 'hashed', 'none']) {
    const p = await k4('350', mode, true);
    check(`20 K4 [${mode}] thank-you success carries ec_resumed:true`, p && p.ec_detection_method === 'stored_recall' && p.ec_resumed === true, p);
    const q = await k4('350', mode, false);
    check(`20 K4 [${mode}] without a tab switch: no ec_resumed`, q && !('ec_resumed' in q), q);
  }
  {
    const p = await k4('330', 'plain', true);
    check('20 K4 baseline: old build has no ec_resumed on the thank-you page', p && !('ec_resumed' in p), p);
  }

  console.log('== 3.5.1 lightbox form (form rendered without its context script)');
  for (const ver of ['330', '350']) {
    const d = await makeDom(ver, C(), { lightbox: true, inline: true }); const w = d.window;
    await fill(w, ['first', 'last', 'email']); await sleep(60); await submitError(w, ['phone']);
    const fl = F(w)[0];
    await fill(w, ALL); await submitSuccess(w);
    const p = S(w)[0];
    if (ver === '330') check('lightbox baseline: old build loses the form ID', p && p.form_id !== 'F1', p && p.form_id);
    else {
      check('lightbox: success keeps the form ID and button text', p && p.form_id === 'F1' && p.form_cta === 'Send' && p.ec_email === 'janet.tester@example.com', p);
      check('lightbox: failed fields are field titles', fl && JSON.stringify(fl.ec_failed_fields) === '["Phone"]', fl && fl.ec_failed_fields);
    }
  }

  console.log('== 14-24 abandonment (shared tests)');
  await runAbandonTests({
    prefix: 'squarespace', newVer: '350', oldVer: '330', base: BASE,
    makeDom, fill, focus, submitSuccess, submitPending, submitError, status,
    keyOf: (n) => KEY[n], formId: (form) => (form ? (form === form.ownerDocument.querySelectorAll('form')[1] ? 'F2' : 'F1') : 'F1'),
    names: ['first', 'last', 'email', 'phone', 'message'], total: 6, values: V,
    routeChange: (w) => w.history.pushState({}, '', '/other-page'),
  }, check);

  console.log(`\n${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
