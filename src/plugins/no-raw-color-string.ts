import {plugin as shadcnPlugin} from '@shadcn/lint';
import type {ESLint, Rule} from 'eslint';

type ReportDescriptor = {
  data?: Record<string, unknown>;
  messageId?: string;
  node?: unknown;
};

const noRawColors = (shadcnPlugin as unknown as ESLint.Plugin).rules![
  'no-raw-colors'
] as Rule.RuleModule;

/** Runs `shadcn/no-raw-colors` with its reports sent to `onReport`. */
const createCaptured = (
  context: Rule.RuleContext,
  options: Record<string, unknown>,
  onReport: (descriptor: ReportDescriptor) => void,
): Rule.RuleListener =>
  noRawColors.create(
    Object.create(context, {
      options: {value: [options]},
      report: {value: onReport},
    }) as Rule.RuleContext,
  );

/**
 * Reports raw colors in the strings `shadcn/no-raw-colors` does not follow to
 * a class, such as an object of class strings looked up by a prop.
 *
 * That rule's own `scanAllStrings` option reads the same strings, but it also
 * reports undeclared tokens in them, and any hyphenated word that starts like
 * a color utility reads as one ("to-do", "from-email", "stroke-width"). This
 * rule keeps only its raw color reports, which name a real Tailwind color, and
 * drops the strings `shadcn/no-raw-colors` already reports. Give both rules
 * the same options.
 */
const noRawColorStringRule: Rule.RuleModule = {
  create: (context) => {
    const options = (context.options[0] ?? {}) as Record<string, unknown>;
    const reported = new Map<unknown, Set<unknown>>();
    const found: ReportDescriptor[] = [];

    const visitors = [
      createCaptured(context, options, ({data, node}) => {
        const classNames = reported.get(node) ?? new Set();
        reported.set(node, classNames.add(data?.className));
      }),
      createCaptured(
        context,
        {...options, scanAllStrings: true},
        (descriptor) => {
          if (descriptor.messageId?.startsWith('paletteClass')) {
            found.push(descriptor);
          }
        },
      ),
    ];

    const listener: Record<string, (node: never) => void> = {};

    for (const selector of new Set(visitors.flatMap(Object.keys))) {
      listener[selector] = (node) => {
        for (const visitor of visitors) {
          (visitor[selector] as ((node: never) => void) | undefined)?.(node);
        }
      };
    }

    return {
      ...listener,
      // A string is often declared before the class that uses it, so what
      // `shadcn/no-raw-colors` reports is only known at the end.
      'Program:exit': () => {
        for (const descriptor of found) {
          if (!reported.get(descriptor.node)?.has(descriptor.data?.className)) {
            context.report(descriptor as Rule.ReportDescriptor);
          }
        }
      },
    } as Rule.RuleListener;
  },
  meta: {
    ...noRawColors.meta,
    docs: {
      description:
        'Disallow raw Tailwind colors in strings `shadcn/no-raw-colors` does not follow',
    },
  },
};

const plugin: ESLint.Plugin = {
  meta: {
    name: 'no-raw-color-string',
    version: '0.1.0',
  },
  rules: {
    'no-raw-color-string': noRawColorStringRule,
  },
};

export default plugin;
