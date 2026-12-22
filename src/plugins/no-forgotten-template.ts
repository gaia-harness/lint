import type {ESLint, Rule, Scope} from 'eslint';

/** The first name inside each `${...}`: `${user.name}` gives `user`. */
const PLACEHOLDER = /\$\{\s*([$A-Z_a-z][\w$]*)/g;

/** Whether the file itself declares or imports the name; globals do not count. */
const isDeclared = (name: string, scope: Scope.Scope | null): boolean =>
  !!scope &&
  (!!scope.set.get(name)?.defs.length || isDeclared(name, scope.upper));

const noForgottenTemplateRule: Rule.RuleModule = {
  create: (context) => ({
    Literal: (node) => {
      if (typeof node.value !== 'string') {
        return;
      }
      const scope = context.sourceCode.getScope(node);
      const name = [...node.value.matchAll(PLACEHOLDER)]
        .map(([, identifier]) => identifier)
        .find(
          (identifier) => identifier === 'this' || isDeclared(identifier, scope),
        );

      if (name) {
        context.report({data: {name}, messageId: 'noForgottenTemplate', node});
      }
    },
  }),
  meta: {
    docs: {
      description:
        'Disallow a `${name}` placeholder in a plain string when `name` is a variable in scope',
    },
    messages: {
      noForgottenTemplate:
        '`{{name}}` is a variable here, but a quoted string does not interpolate it. Use backticks.',
    },
    schema: [],
    type: 'problem',
  },
};

const plugin: ESLint.Plugin = {
  meta: {
    name: 'no-forgotten-template',
    version: '0.1.0',
  },
  rules: {
    'no-forgotten-template': noForgottenTemplateRule,
  },
};

export default plugin;
