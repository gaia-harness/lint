import {plugins} from 'eslint-config-airbnb-extended';
import type {ESLint, Rule} from 'eslint';

const importXRule = (plugins.importX.plugins?.['import-x'] as ESLint.Plugin)
  .rules?.['no-useless-path-segments'] as Rule.RuleModule;

// The last path segment carries a file extension (`index.js`, `foo.ts`).
const EXTENSION_PATTERN = /\.[^./]+$/;

const hasExtension = (specifier: string): boolean =>
  EXTENSION_PATTERN.test(specifier.split('/').at(-1) ?? '');

/**
 * Whether a report would turn an import that names a file with an explicit
 * extension into one without it, such as `'../index.js'` into `'..'`. Under
 * NodeNext ESM a specifier must name the file, and a directory does not
 * resolve, so that rewrite breaks the import.
 */
const dropsExplicitExtension = (descriptor: Rule.ReportDescriptor): boolean => {
  const data = descriptor.data ?? {};
  const importPath = String(data.importPath ?? '');
  const proposedPath = String(data.proposedPath ?? '');
  return hasExtension(importPath) && !hasExtension(proposedPath);
};

/**
 * `import-x/no-useless-path-segments`, minus any report that would strip an
 * explicit file extension. Since import-x 4.20.0 the rule reports
 * `'../index.js'` as `'..'` in a TypeScript project, and its autofix leaves a
 * directory import that NodeNext ESM cannot resolve. An extensionless
 * `'../index'` is still reported and rewritten to `'..'`.
 */
const explicitExtensionPathSegmentsRule: Rule.RuleModule = {
  create: (context) =>
    importXRule.create(
      Object.create(context, {
        report: {
          value: (descriptor: Rule.ReportDescriptor) => {
            if (!dropsExplicitExtension(descriptor)) {
              context.report(descriptor);
            }
          },
        },
      }) as Rule.RuleContext,
    ),
  meta: {
    ...importXRule.meta,
    docs: {
      description:
        'Forbid unnecessary path segments in imports, keeping any explicit file extension',
    },
  },
};

const plugin: ESLint.Plugin = {
  meta: {
    name: 'explicit-extension-imports',
    version: '0.1.0',
  },
  rules: {
    'no-useless-path-segments': explicitExtensionPathSegmentsRule,
  },
};

export default plugin;
