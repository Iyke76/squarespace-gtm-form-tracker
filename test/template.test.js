// GTM template tests, run outside GTM. Run: npm test
// 1. Runs the template's own ___TESTS___ scenarios against a small stand-in for the
//    GTM sandbox test API (mock, runCode, assertThat, assertApi).
// 2. Runs the template's sandboxed code in jsdom, with injectScript mapped to the
//    local listener file, and checks the listener starts with the template's config.
const fs = require('fs');
const VERSION = (require('fs').readFileSync(require('path').join(__dirname, '..', 'squarespace-form-tracker.js'), 'utf8').match(/_ec_squarespace_tracker_version="([^"]+)"/) || [])[1];
const path = require('path');
const vm = require('vm');
const { JSDOM } = require('jsdom');

const tpl = fs.readFileSync(path.join(__dirname, '..', 'template', 'template.tpl'), 'utf8');
const section = (name) => {
  const m = tpl.split(/^___([A-Z_]+)___\s*$/m);
  const i = m.indexOf(name);
  if (i < 0) throw new Error('missing section ' + name);
  return m[i + 1].trim();
};
const code = section('SANDBOXED_JS_FOR_WEB_TEMPLATE');
const params = JSON.parse(section('TEMPLATE_PARAMETERS'));
const perms = JSON.parse(section('WEB_PERMISSIONS'));
JSON.parse(section('INFO'));

let pass = 0, fail = 0;
const check = (name, ok, info) => {
  if (ok) { pass++; console.log('PASS', name); }
  else { fail++; console.log('FAIL', name, info === undefined ? '' : JSON.stringify(info).slice(0, 400)); }
};
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const runSandbox = (apis, data) => vm.runInNewContext('(function(){' + code + '\n})()', {
  require: (n) => { if (!(n in apis)) throw new Error('API not provided: ' + n); return apis[n]; },
  data,
});
const baseApis = () => ({
  setInWindow: () => true,
  injectScript: (u, ok) => ok(),
  logToConsole: () => {},
  makeString: (v) => (v === undefined || v === null ? '' : String(v)),
});

// --- 1. the template's own test scenarios ------------------------------------
const testsYaml = section('TESTS');
const setup = testsYaml.split(/^setup: \|-\n/m)[1].replace(/^  /gm, '');
const scenarios = [...testsYaml.matchAll(/^- name: (.*)\n  code: \|-\n((?:    .*\n?|\n)*)/gm)]
  .map((m) => ({ name: m[1], body: m[2].replace(/^    /gm, '') }));
check('template has 3 test scenarios', scenarios.length === 3, scenarios.map((s) => s.name));
for (const sc of scenarios) {
  const apis = baseApis();
  const calls = {};
  let ok = true, why = '';
  const fail_ = (msg) => { ok = false; why = why || msg; };
  const assertThat = (v) => ({
    isEqualTo: (x) => { if (!eq(v, x)) fail_(JSON.stringify(v) + ' != ' + JSON.stringify(x)); },
    isTrue: () => { if (v !== true) fail_(v + ' is not true'); },
    isFalse: () => { if (v !== false) fail_(v + ' is not false'); },
  });
  try {
    vm.runInNewContext(setup + '\n' + sc.body, {
      mock: (n, fn) => { apis[n] = fn; },
      assertThat,
      assertApi: (n) => ({
        wasCalled: () => { if (!calls[n]) fail_(n + ' not called'); },
        wasNotCalled: () => { if (calls[n]) fail_(n + ' was called'); },
      }),
      runCode: (d) => {
        const data = Object.assign({}, d, {
          gtmOnSuccess: () => { calls.gtmOnSuccess = 1; },
          gtmOnFailure: () => { calls.gtmOnFailure = 1; },
        });
        runSandbox(apis, data);
      },
    });
  } catch (e) { fail_(String(e)); }
  check('scenario: ' + sc.name, ok, why);
}

// --- permissions and fields ---------------------------------------------------
const permIds = perms.map((p) => p.instance.key.publicId).sort();
check('permissions are exactly access_globals, inject_script, logging', eq(permIds, ['access_globals', 'inject_script', 'logging']), permIds);
const urlPerm = JSON.stringify(perms.find((p) => p.instance.key.publicId === 'inject_script'));
check('inject_script only allows the jsDelivr release URLs', urlPerm.includes('https://cdn.jsdelivr.net/gh/Iyke76/squarespace-gtm-form-tracker@*') && (urlPerm.match(/https:\/\//g) || []).length === 1);
const flat = [];
const walk = (ps) => ps.forEach((p) => { flat.push(p); if (p.subParams) walk(p.subParams); });
walk(params);
const field = (n) => flat.find((p) => p.name === n);
check('strictSuccess defaults to on in the template', field('strictSuccess').defaultValue === true);
const urlRe = new RegExp(field('scriptUrl').valueValidators[0].args[0]);
check('default script URL passes its own validator', urlRe.test(field('scriptUrl').defaultValue));
check('validator rejects other hosts', !urlRe.test('https://evil.example.com/squarespace-form-tracker.js'));

// --- 2. end to end: template code + real listener in jsdom --------------------
(async () => {
  const listener = fs.readFileSync(path.join(__dirname, '..', 'squarespace-form-tracker.js'), 'utf8');
  const ctx = { formId: 'F1', formFields: [{ id: 'email-y1', title: 'Email', type: 'email' }], formSubmitButtonText: 'Send', successRedirect: '' };
  const html = `<!doctype html><html><body><div class="sqs-block form-block sqs-block-form" data-website-component-id="b1">
<script type="application/json" class="sqs-form-block-context">${JSON.stringify(ctx)}</script>
<div class="form-wrapper"><form class="react-form-contents"><div class="form-item"><input id="email-y1-field" type="email"></div>
<button type="submit" class="form-submit-button"><span class="form-submit-button-label">Send</span></button></form></div></div></body></html>`;
  const dom = new JSDOM(html, { url: 'https://example.com/contact', runScripts: 'outside-only', pretendToBeVisual: true });
  const w = dom.window;
  Object.defineProperty(w, 'crypto', { value: require('crypto').webcrypto, configurable: true });
  w.dataLayer = [];
  let injected = null;
  const apis = baseApis();
  apis.setInWindow = (k, v, override) => { if (k !== 'EC_FORM_CONFIG') return false; if (w[k] && !override) return false; w[k] = JSON.parse(JSON.stringify(v)); return true; };
  apis.injectScript = (url, ok, bad) => { injected = url; try { w.eval(listener); ok(); } catch (e) { console.error(e); bad(); } };
  let result = '';
  runSandbox(apis, {
    piiMode: 'hashed', strictSuccess: true, trackAbandon: true, abandonOnHidden: false, payload: 'lean', failedPayload: 'minimal',
    rawFields: 'list', rawFieldsList: 'Service', hashPii: false, formNameField: 'form_name', defaultCountryCode: '44', countryCodeField: '',
    redactFields: 'Notes', debug: false, scriptUrl: '',
    gtmOnSuccess: () => { result = 'success'; }, gtmOnFailure: () => { result = 'failure'; },
  });
  await new Promise((r) => setTimeout(r, 1300));
  const st = w._ecFormTrackers && w._ecFormTrackers.squarespace && w._ecFormTrackers.squarespace.status();
  check('template loads the default pinned URL when the field is blank', injected === 'https://cdn.jsdelivr.net/gh/Iyke76/squarespace-gtm-form-tracker@648534e4c2fe7aa2794923644ea355c3712eec88/squarespace-form-tracker.js', injected);
  check('tag reports success after the listener loads', result === 'success', result);
  check('listener started and attached the form', !!st && st.version === VERSION && st.formsAttached === 1, st && { v: st.version, n: st.formsAttached });
  check('listener uses the template config', !!st && st.config.piiMode === 'hashed' && st.config.strictSuccess === true && st.config.abandonOnHidden === false && eq(st.config.allowFields, ['Service']), st && st.config);
  const hb = w.dataLayer.find((e) => e.event === 'ec_tracker_initialized');
  check('heartbeat reports hashed mode and abandonment on', !!hb && hb.ec_pii_mode === 'hashed' && hb.ec_abandon === true, hb);
  console.log(`\n${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
