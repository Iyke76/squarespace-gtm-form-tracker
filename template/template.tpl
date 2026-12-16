___TERMS_OF_SERVICE___

By creating or modifying this file you agree to Google Tag Manager's Community
Template Gallery Developer Terms of Service available at
https://developers.google.com/tag-manager/gallery-tos (or such other URL as
Google may provide), as modified from time to time.


___INFO___

{
  "type": "TAG",
  "id": "cvt_temp_public_id",
  "version": 1,
  "securityGroups": [],
  "displayName": "Squarespace Form Listener",
  "categories": [
    "ANALYTICS",
    "CONVERSIONS"
  ],
  "brand": {
    "id": "brand_dummy",
    "displayName": "Iyrex Media"
  },
  "description": "Tracks the Squarespace native Form Block: a success event only when Squarespace has saved the entry, failed submits and abandoned forms. Optional Enhanced Conversions data. Fire on Initialization - All Pages.",
  "containerContexts": [
    "WEB"
  ]
}


___TEMPLATE_PARAMETERS___

[
  {
    "type": "LABEL",
    "name": "intro",
    "displayName": "Pushes squarespace_form_success, squarespace_form_failed and squarespace_form_abandon to the dataLayer. Fire this tag on <strong>Initialization - All Pages</strong> so it is ready before anyone submits. Docs: iyrexmedia.com/squarespace-gtm-tracking/"
  },
  {
    "type": "SELECT",
    "name": "piiMode",
    "displayName": "Contact data in the dataLayer",
    "macrosInSelect": false,
    "selectItems": [
      {
        "value": "plain",
        "displayValue": "Plain: normalised email, phone, name, address (for Enhanced Conversions)"
      },
      {
        "value": "hashed",
        "displayValue": "Hashed: email and phone only as SHA-256"
      },
      {
        "value": "none",
        "displayValue": "None: no contact data"
      }
    ],
    "simpleValueType": true,
    "defaultValue": "plain",
    "help": "Plain puts readable contact data in the dataLayer, where any script on the page can read it. Use it only when a Google Ads or Meta tag needs the ec_* keys. Failed and abandon events never carry contact data in any mode."
  },
  {
    "type": "CHECKBOX",
    "name": "strictSuccess",
    "checkboxText": "Count a lead only on a confirmed save (no guesses from a page unload after Submit)",
    "simpleValueType": true,
    "defaultValue": true,
    "help": "Recommended. Untick to also count a page unload right after Submit as a lead (the v3.5.0 Custom HTML default), which can catch some redirect forms but may count a few leads that were never saved."
  },
  {
    "type": "CHECKBOX",
    "name": "trackAbandon",
    "checkboxText": "Track form abandonment (squarespace_form_abandon)",
    "simpleValueType": true,
    "defaultValue": true
  },
  {
    "type": "CHECKBOX",
    "name": "abandonOnHidden",
    "checkboxText": "Treat the tab going hidden as an exit (catches mobile app switches)",
    "simpleValueType": true,
    "defaultValue": true,
    "enablingConditions": [
      {
        "paramName": "trackAbandon",
        "paramValue": true,
        "type": "EQUALS"
      }
    ]
  },
  {
    "type": "GROUP",
    "name": "advanced",
    "displayName": "Advanced",
    "groupStyle": "ZIPPY_CLOSED",
    "subParams": [
      {
        "type": "SELECT",
        "name": "payload",
        "displayName": "Payload",
        "macrosInSelect": false,
        "selectItems": [
          {
            "value": "lean",
            "displayValue": "Lean: only keys with a use"
          },
          {
            "value": "full",
            "displayValue": "Full: the v3.3.0 key set"
          }
        ],
        "simpleValueType": true,
        "defaultValue": "lean"
      },
      {
        "type": "SELECT",
        "name": "failedPayload",
        "displayName": "Failed events",
        "macrosInSelect": false,
        "selectItems": [
          {
            "value": "minimal",
            "displayValue": "Minimal: no contact data"
          },
          {
            "value": "full",
            "displayValue": "Full: contact data included (v3.3.0 behaviour)"
          }
        ],
        "simpleValueType": true,
        "defaultValue": "minimal"
      },
      {
        "type": "SELECT",
        "name": "rawFields",
        "displayName": "Raw field values (ec_raw_fields)",
        "macrosInSelect": false,
        "selectItems": [
          {
            "value": "off",
            "displayValue": "Off"
          },
          {
            "value": "list",
            "displayValue": "Only these field titles"
          },
          {
            "value": "all",
            "displayValue": "All fields"
          }
        ],
        "simpleValueType": true,
        "defaultValue": "off",
        "help": "Keep this off for GA4. Field values can contain personal data."
      },
      {
        "type": "TEXT",
        "name": "rawFieldsList",
        "displayName": "Field titles to send (comma-separated)",
        "simpleValueType": true,
        "defaultValue": "",
        "help": "Example: Service, Location",
        "enablingConditions": [
          {
            "paramName": "rawFields",
            "paramValue": "list",
            "type": "EQUALS"
          }
        ]
      },
      {
        "type": "CHECKBOX",
        "name": "hashPii",
        "checkboxText": "Also add SHA-256 hashes of email and phone in plain mode",
        "simpleValueType": true,
        "defaultValue": false
      },
      {
        "type": "TEXT",
        "name": "formNameField",
        "displayName": "Form name field",
        "simpleValueType": true,
        "defaultValue": "form_name",
        "help": "Title of a Hidden field whose value is pushed as form_name."
      },
      {
        "type": "TEXT",
        "name": "defaultCountryCode",
        "displayName": "Default phone country code",
        "simpleValueType": true,
        "defaultValue": "1",
        "valueValidators": [
          {
            "type": "REGEX",
            "args": [
              "^[0-9]{0,4}$"
            ]
          }
        ]
      },
      {
        "type": "TEXT",
        "name": "countryCodeField",
        "displayName": "Country field title (optional)",
        "simpleValueType": true,
        "defaultValue": ""
      },
      {
        "type": "TEXT",
        "name": "redactFields",
        "displayName": "Extra field titles to always strip (comma-separated)",
        "simpleValueType": true,
        "defaultValue": ""
      },
      {
        "type": "CHECKBOX",
        "name": "debug",
        "checkboxText": "Debug logs in the browser console (testing only)",
        "simpleValueType": true,
        "defaultValue": false
      },
      {
        "type": "TEXT",
        "name": "scriptUrl",
        "displayName": "Listener file",
        "simpleValueType": true,
        "defaultValue": "https://cdn.jsdelivr.net/gh/Iyke76/squarespace-gtm-form-tracker@648534e4c2fe7aa2794923644ea355c3712eec88/squarespace-form-tracker.js",
        "help": "The listener file, pinned to the v3.5.0 release commit on jsDelivr. To load another release, change only the commit or tag after @. To self-host, edit the template's Injects Scripts permission to allow your URL.",
        "valueValidators": [
          {
            "type": "REGEX",
            "args": [
              "^https://cdn\\.jsdelivr\\.net/gh/Iyke76/squarespace-gtm-form-tracker@[A-Za-z0-9._-]+/squarespace-form-tracker\\.js$"
            ]
          }
        ]
      }
    ]
  }
]


___SANDBOXED_JS_FOR_WEB_TEMPLATE___

const setInWindow = require('setInWindow');
const injectScript = require('injectScript');
const logToConsole = require('logToConsole');
const makeString = require('makeString');

const splitList = function (value) {
  const out = [];
  if (!value) return out;
  makeString(value).split(',').forEach(function (item) {
    const t = item.trim();
    if (t) out.push(t);
  });
  return out;
};

const config = {
  debug: data.debug === true,
  hashPii: data.hashPii === true,
  piiMode: data.piiMode || 'plain',
  payload: data.payload || 'lean',
  failedPayload: data.failedPayload || 'minimal',
  strictSuccess: data.strictSuccess !== false,
  trackAbandon: data.trackAbandon !== false,
  abandonOnHidden: data.abandonOnHidden !== false,
  formNameField: makeString(data.formNameField || 'form_name'),
  defaultCountryCode: makeString(data.defaultCountryCode || '1'),
  countryCodeField: makeString(data.countryCodeField || ''),
  redactFields: splitList(data.redactFields)
};

if (data.rawFields === 'all') {
  config.rawFields = true;
} else if (data.rawFields === 'list') {
  config.rawFields = splitList(data.rawFieldsList);
} else {
  config.rawFields = false;
}

const url = data.scriptUrl || 'https://cdn.jsdelivr.net/gh/Iyke76/squarespace-gtm-form-tracker@648534e4c2fe7aa2794923644ea355c3712eec88/squarespace-form-tracker.js';

if (setInWindow('EC_FORM_CONFIG', config, true)) {
  if (config.debug) logToConsole('[EC] Squarespace listener template: loading', url, config);
  injectScript(url, data.gtmOnSuccess, data.gtmOnFailure, url);
} else {
  logToConsole('[EC] Squarespace listener template: could not set EC_FORM_CONFIG');
  data.gtmOnFailure();
}


___WEB_PERMISSIONS___

[
  {
    "instance": {
      "key": {
        "publicId": "access_globals",
        "versionId": "1"
      },
      "param": [
        {
          "key": "keys",
          "value": {
            "type": 2,
            "listItem": [
              {
                "type": 3,
                "mapKey": [
                  {
                    "type": 1,
                    "string": "key"
                  },
                  {
                    "type": 1,
                    "string": "read"
                  },
                  {
                    "type": 1,
                    "string": "write"
                  },
                  {
                    "type": 1,
                    "string": "execute"
                  }
                ],
                "mapValue": [
                  {
                    "type": 1,
                    "string": "EC_FORM_CONFIG"
                  },
                  {
                    "type": 8,
                    "boolean": true
                  },
                  {
                    "type": 8,
                    "boolean": true
                  },
                  {
                    "type": 8,
                    "boolean": false
                  }
                ]
              }
            ]
          }
        }
      ]
    },
    "clientAnnotations": {
      "isEditedByUser": true
    },
    "isRequired": true
  },
  {
    "instance": {
      "key": {
        "publicId": "inject_script",
        "versionId": "1"
      },
      "param": [
        {
          "key": "urls",
          "value": {
            "type": 2,
            "listItem": [
              {
                "type": 1,
                "string": "https://cdn.jsdelivr.net/gh/Iyke76/squarespace-gtm-form-tracker@*"
              }
            ]
          }
        }
      ]
    },
    "clientAnnotations": {
      "isEditedByUser": true
    },
    "isRequired": true
  },
  {
    "instance": {
      "key": {
        "publicId": "logging",
        "versionId": "1"
      },
      "param": [
        {
          "key": "environments",
          "value": {
            "type": 1,
            "string": "debug"
          }
        }
      ]
    },
    "isRequired": true
  }
]


___TESTS___

scenarios:
- name: Defaults set the config and load the pinned listener
  code: |-
    let cfg;
    mock('setInWindow', function (key, value, override) {
      assertThat(key).isEqualTo('EC_FORM_CONFIG');
      assertThat(override).isTrue();
      cfg = value;
      return true;
    });
    mock('injectScript', function (url, onSuccess) {
      assertThat(url).isEqualTo('https://cdn.jsdelivr.net/gh/Iyke76/squarespace-gtm-form-tracker@648534e4c2fe7aa2794923644ea355c3712eec88/squarespace-form-tracker.js');
      onSuccess();
    });
    runCode(mockData);
    assertThat(cfg.piiMode).isEqualTo('plain');
    assertThat(cfg.strictSuccess).isTrue();
    assertThat(cfg.trackAbandon).isTrue();
    assertThat(cfg.abandonOnHidden).isTrue();
    assertThat(cfg.payload).isEqualTo('lean');
    assertThat(cfg.failedPayload).isEqualTo('minimal');
    assertThat(cfg.rawFields).isFalse();
    assertThat(cfg.formNameField).isEqualTo('form_name');
    assertThat(cfg.redactFields).isEqualTo([]);
    assertApi('gtmOnSuccess').wasCalled();
- name: Hashed mode, allowlist and redact list are passed through
  code: |-
    let cfg;
    mock('setInWindow', function (key, value) { cfg = value; return true; });
    mock('injectScript', function (url, onSuccess) { onSuccess(); });
    mockData.piiMode = 'hashed';
    mockData.rawFields = 'list';
    mockData.rawFieldsList = ' Service, Location ,,';
    mockData.redactFields = 'Notes';
    mockData.strictSuccess = false;
    mockData.trackAbandon = false;
    runCode(mockData);
    assertThat(cfg.piiMode).isEqualTo('hashed');
    assertThat(cfg.rawFields).isEqualTo(['Service', 'Location']);
    assertThat(cfg.redactFields).isEqualTo(['Notes']);
    assertThat(cfg.strictSuccess).isFalse();
    assertThat(cfg.trackAbandon).isFalse();
- name: A failed script load reports failure
  code: |-
    mock('setInWindow', function () { return true; });
    mock('injectScript', function (url, onSuccess, onFailure) { onFailure(); });
    runCode(mockData);
    assertApi('gtmOnFailure').wasCalled();
    assertApi('gtmOnSuccess').wasNotCalled();
setup: |-
  const mockData = {
    piiMode: 'plain',
    strictSuccess: true,
    trackAbandon: true,
    abandonOnHidden: true,
    payload: 'lean',
    failedPayload: 'minimal',
    rawFields: 'off',
    rawFieldsList: '',
    hashPii: false,
    formNameField: 'form_name',
    defaultCountryCode: '1',
    countryCodeField: '',
    redactFields: '',
    debug: false,
    scriptUrl: 'https://cdn.jsdelivr.net/gh/Iyke76/squarespace-gtm-form-tracker@648534e4c2fe7aa2794923644ea355c3712eec88/squarespace-form-tracker.js'
  };


___NOTES___

Squarespace Form Listener template v1 (listener v3.5.0). Iyke Abel, Iyrex Media.
Loads the MIT-licensed listener from a tagged GitHub release via jsDelivr.
