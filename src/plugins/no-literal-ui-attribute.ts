import type {ESLint, Rule} from 'eslint';

type Expression = {
  alternate?: Expression;
  consequent?: Expression;
  expression?: Expression;
  left?: Expression;
  quasis?: {value: {raw: string}}[];
  right?: Expression;
  type: string;
  value?: unknown;
};

type JsxAttribute = {name: {name: string}; value: Expression | null};

/**
 * Text that needs translating: it has a letter, and is not only capitals,
 * digits and separators (`USD`, `A-1`), which `i18next/no-literal-string`
 * also lets through.
 */
const isCopy = (text: string): boolean =>
  /\p{L}/u.test(text) && !/^[\d\sA-Z_-]+$/.test(text);

/** Whether the attribute can render hard-coded copy, through any branch. */
const hasLiteralCopy = (node: Expression | null | undefined): boolean => {
  switch (node?.type) {
    case 'ConditionalExpression':
      return hasLiteralCopy(node.consequent) || hasLiteralCopy(node.alternate);
    case 'JSXExpressionContainer':
      return hasLiteralCopy(node.expression);
    case 'Literal':
      return typeof node.value === 'string' && isCopy(node.value);
    case 'LogicalExpression':
      return hasLiteralCopy(node.left) || hasLiteralCopy(node.right);
    case 'TemplateLiteral':
      return !!node.quasis?.some(({value}) => isCopy(value.raw));
    default:
      return false;
  }
};

const noLiteralUiAttributeRule: Rule.RuleModule = {
  create: (context) => ({
    'JSXAttribute[name.name=/^(?:alt|aria-label|placeholder|title)$/]': (
      node: Rule.Node,
    ) => {
      const attribute = node as unknown as JsxAttribute;

      if (hasLiteralCopy(attribute.value)) {
        context.report({
          data: {name: attribute.name.name},
          messageId: 'noLiteralUiAttribute',
          node,
        });
      }
    },
  }),
  meta: {
    docs: {
      description:
        'Disallow literal text in alt, aria-label, placeholder and title',
    },
    messages: {
      noLiteralUiAttribute:
        "Users read or hear `{{name}}`, so translate it: `{{name}}={t('key')}`.",
    },
    schema: [],
    type: 'problem',
  },
};

const plugin: ESLint.Plugin = {
  meta: {
    name: 'no-literal-ui-attribute',
    version: '0.1.0',
  },
  rules: {
    'no-literal-ui-attribute': noLiteralUiAttributeRule,
  },
};

export default plugin;
