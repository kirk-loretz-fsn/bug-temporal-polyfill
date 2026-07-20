// `Intl` is exported as a real value at runtime by temporal-polyfill
// (see node_modules/temporal-polyfill/index.js: `export { IntlExport as Intl }`),
// but its type declarations only expose it as a type-only namespace, via
// `export * from 'temporal-spec'` where `temporal-spec` declares
// `export namespace Intl { interface DateTimeFormat { ... } }` with no value.
//
// Under `verbatimModuleSyntax`, that produces two errors on the code below:
//
//   error TS1484: 'Intl' is a type and must be imported using a type-only
//                 import when 'verbatimModuleSyntax' is enabled.
//   error TS2708: Cannot use namespace 'TemporalIntl' as a value.
//
// There is no way to both import the value (needed to call `new ...`) and keep
// the extended `DateTimeFormat` type. Worked in temporal-polyfill@0.3.2.

import { Intl as TemporalIntl } from "temporal-polyfill";

const dateFormatter = new TemporalIntl.DateTimeFormat("en-US", {
  dateStyle: "medium",
});

console.log(dateFormatter.format(new Date()));