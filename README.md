# temporal-polyfill: `Intl` export is value at runtime but type-only in declarations

`temporal-polyfill@1.0.1` exports `Intl` as a **runtime value**, but its type
declarations expose `Intl` only as a **type-only namespace**. Under
TypeScript's `verbatimModuleSyntax`, this makes it impossible to import `Intl`
and use `new Intl.DateTimeFormat(...)`. This worked in `0.3.2`.

## Reproduce

```bash
npm install
npm run type-check
```

Output:

```
repro.ts(16,10): error TS1484: 'Intl' is a type and must be imported using a type-only import when 'verbatimModuleSyntax' is enabled.
repro.ts(18,27): error TS2708: Cannot use namespace 'TemporalIntl' as a value.
```

`repro.ts` is the standard, documented usage:

```ts
import { Intl as TemporalIntl } from "temporal-polyfill";

const dateFormatter = new TemporalIntl.DateTimeFormat("en-US", {
  dateStyle: "medium",
});
```

## Versions

- temporal-polyfill 1.0.1
- temporal-spec 1.0.0 (transitive)
- typescript 6.0.3 (also reproduces on 5.x)
- `verbatimModuleSyntax: true` (see `tsconfig.json`)

## Root cause

The runtime **does** export `Intl` as a value:

```js
// node_modules/temporal-polyfill/index.js
const IntlExport = NativeTemporal ? Intl : IntlExtended;
export { IntlExport as Intl, Temporal, toTemporalInstant };
```

But the type declarations only re-export a **type-only** namespace:

```ts
// node_modules/temporal-polyfill/index.d.ts
export * from 'temporal-spec';
```

```ts
// node_modules/temporal-spec/index.d.ts
export namespace Intl {
  interface DateTimeFormat extends /* ... */ { /* ...only types... */ }
}
```

Because `namespace Intl` contains only types, it produces no value binding.
`verbatimModuleSyntax` therefore treats `import { Intl }` as a type-only import
(TS1484) and forbids using it as a value (TS2708). There is no import form that
gets both the value and the extended `DateTimeFormat` type.

For comparison, `0.3.2` shipped a declaration that carried a value binding for
`Intl`, so the same code compiled.

## Suggested fix

Add a value declaration for `Intl.DateTimeFormat` in `temporal-spec` (or in
`temporal-polyfill`'s own `index.d.ts`) so the namespace has a runtime value
matching the JS export, e.g.:

```ts
export namespace Intl {
  interface DateTimeFormat extends /* ... */ { /* ... */ }

  const DateTimeFormat: {
    new (
      locales?: globalThis.Intl.LocalesArgument,
      options?: globalThis.Intl.DateTimeFormatOptions,
    ): DateTimeFormat;
    (
      locales?: globalThis.Intl.LocalesArgument,
      options?: globalThis.Intl.DateTimeFormatOptions,
    ): DateTimeFormat;
    readonly prototype: DateTimeFormat;
    supportedLocalesOf: typeof globalThis.Intl.DateTimeFormat.supportedLocalesOf;
  };
}
```

With that declaration present, `repro.ts` type-checks cleanly.
