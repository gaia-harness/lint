import type {Linter} from 'eslint';

type Restriction = {message: string; selector: string};

export type RestrictedSyntaxOptions = {
  /** Ban manual memoization, which React Compiler makes redundant. */
  reactCompiler: boolean;
};

const DEFAULT_FUNCTION_RESTRICTION: Restriction = {
  // `prefer-arrow-functions` has a hardcoded exemption for named
  // default-exported declarations
  // (`guard.js:hasNameAndIsExportedAsDefaultExport`), so
  // `export default function Foo() {}` slips through. This selector
  // closes that gap.
  message:
    'Use `const Name = () => {}; export default Name;` instead. The prefer-arrow-functions plugin exempts named default-exported declarations upstream.',
  selector: 'ExportDefaultDeclaration > FunctionDeclaration',
};

/** Plain TypeScript, for projects with or without a UI. */
const BASE_RESTRICTIONS: Restriction[] = [
  DEFAULT_FUNCTION_RESTRICTION,
  {
    // Calls only: point-free `items.filter(Boolean)` passes.
    message:
      'Use `!!value` instead of `Boolean(value)`. Point-free use such as `items.filter(Boolean)` is fine.',
    selector: "CallExpression[callee.name='Boolean']",
  },
];

/** JSX that renders the wrong thing. Also on for vendored shadcn ui. */
const RENDER_RESTRICTIONS: Restriction[] = [
  {
    // GAIA never renders `null`. `cond ? <JSX/> : null` is the
    // numeric-0-safe `&&` guard written the long way. Both JSX-null
    // ternary selectors only match a JSXElement/JSXFragment branch, so
    // they are inert outside `.tsx`/`.jsx`.
    message:
      'Do not render `null` from a ternary. Use a boolean-guarded `&&`: `cond && <JSX/>` (coerce a numeric/falsy guard with `!!cond`).',
    selector:
      "ConditionalExpression[alternate.raw='null']:matches([consequent.type='JSXElement'], [consequent.type='JSXFragment'])",
  },
  {
    message:
      'Do not render `null` from a ternary. Invert the condition and use `&&`: `!cond && <JSX/>`.',
    selector:
      "ConditionalExpression[consequent.raw='null']:matches([alternate.type='JSXElement'], [alternate.type='JSXFragment'])",
  },
  {
    // A `.length` left operand is always numeric, so `&&` returns the
    // literal `0` (a renderable value) when the list is empty, leaking
    // "0" into the DOM. `.length` is the single most common numeric-0
    // leak and flagging it has zero false positives. The general
    // `count && <JSX/>` case is caught by `sonarjs/jsx-no-leaked-render`
    // in `guardrails`, which needs type information; this selector
    // needs none, so it still holds where types are unavailable.
    // Report-only: a blind rewrite is unsafe in general.
    message:
      'A numeric `.length` left operand leaks "0" into the DOM when empty. Force a real boolean: `items.length > 0 && <JSX/>`.',
    selector:
      "LogicalExpression[operator='&&'][left.property.name='length']:matches([right.type='JSXElement'],[right.type='JSXFragment'])",
  },
];

/**
 * React conventions. Off for vendored shadcn ui, which writes
 * `React.ComponentProps` and calls `useMemo`.
 */
const REACT_RESTRICTIONS: Restriction[] = [
  {
    // `@eslint-react` covers `useContext` and `<Context.Provider>` only.
    message:
      'Do not render `<Context.Consumer>`. Read the context with `use(Context)`.',
    selector: "JSXOpeningElement > JSXMemberExpression[property.name='Consumer']",
  },
  {
    message:
      "Do not build `className` from a template literal. Use `cn`: `className={cn('base', extra)}`.",
    selector:
      "JSXAttribute[name.name='className'] > JSXExpressionContainer > TemplateLiteral",
  },
  {
    message:
      "Do not use the `React.` namespace in types. Import the type by name: `import type {ReactNode} from 'react'`.",
    selector:
      ":matches(TSQualifiedName[left.name='React'], TSInterfaceHeritage > MemberExpression[object.name='React'])",
  },
  {
    // React passes `null` to a callback ref on unmount, so state set through
    // `ref={setElement}` has to accept it. Element and ref types are exempt.
    message:
      'Use `useState<T>()` instead of `useState<T | null>(null)`: an absent value is `undefined`.',
    selector:
      "CallExpression[callee.name='useState'][arguments.0.raw='null'] > TSTypeParameterInstantiation > TSUnionType:has(> TSNullKeyword):not(:has(> TSTypeReference[typeName.name=/(?:Element|Ref)$/]))",
  },
];

/**
 * Bans the call, not the import, so the disable and its reason sit on each
 * sanctioned memo instead of exempting the whole file.
 */
const MANUAL_MEMO_RESTRICTION: Restriction = {
  message:
    'React Compiler memoizes this. Remove the manual `useMemo`, `useCallback` or `memo`, or disable this line with the reason the compiler cannot cover it.',
  selector:
    "CallExpression:matches([callee.name=/^(?:memo|useCallback|useMemo)$/], [callee.object.name='React'][callee.property.name=/^(?:memo|useCallback|useMemo)$/])",
};

/** Route modules only, in the `reactRouter` group. */
const ROUTE_META_RESTRICTION: Restriction = {
  message:
    'Do not export `meta` from a route module. Render `<title>` and `<meta>` in the page component.',
  selector:
    ":matches(ExportNamedDeclaration > VariableDeclaration > VariableDeclarator[id.name='meta'], ExportNamedDeclaration > FunctionDeclaration[id.name='meta'], ExportSpecifier[exported.name='meta'])",
};

/*
 * ESLint flat config replaces a rule's options WHOLESALE across config objects
 * (it does not merge them), so a later block that sets `no-restricted-syntax`
 * drops every selector it does not repeat. Each block therefore takes a full
 * list from one of the exports below; never write a partial one inline.
 */

/** `base`: no React, so a CLI or a server can use it alone. */
export const BASE_RESTRICTED_SYNTAX: Linter.RuleEntry = [
  'error',
  ...BASE_RESTRICTIONS,
];

const buildReactRestrictions = ({
  reactCompiler,
}: RestrictedSyntaxOptions): Restriction[] => [
  ...BASE_RESTRICTIONS,
  ...RENDER_RESTRICTIONS,
  ...REACT_RESTRICTIONS,
  ...(reactCompiler ? [MANUAL_MEMO_RESTRICTION] : []),
];

/** `react`: the `base` list plus the React selectors. */
export const buildReactRestrictedSyntax = (
  options: RestrictedSyntaxOptions,
): Linter.RuleEntry => ['error', ...buildReactRestrictions(options)];

/** `reactRouter`, route modules: the `react` list plus the `meta` ban. */
export const buildRouteRestrictedSyntax = (
  options: RestrictedSyntaxOptions,
): Linter.RuleEntry => [
  'error',
  ...buildReactRestrictions(options),
  ROUTE_META_RESTRICTION,
];

/** Vendored shadcn ui: no house conventions. */
export const VENDORED_RESTRICTED_SYNTAX: Linter.RuleEntry = [
  'error',
  DEFAULT_FUNCTION_RESTRICTION,
  ...RENDER_RESTRICTIONS,
];
