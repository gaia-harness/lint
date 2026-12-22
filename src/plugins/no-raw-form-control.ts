import type {ESLint, Rule} from 'eslint';

type JsxAttribute = {
  name?: {name?: unknown};
  type: string;
  value?: {
    expression?: {type: string; value?: unknown};
    type: string;
    value?: unknown;
  } | null;
};

type JsxOpeningElement = {
  attributes: JsxAttribute[];
  name: {name: string};
};

/** Input types the project has no styled control for. */
const ALLOWED_INPUT_TYPES = new Set<unknown>(['file', 'hidden', 'range']);

/** The static `type`, from `type="x"` or `type={'x'}`; otherwise undefined. */
const getStaticType = ({attributes}: JsxOpeningElement): unknown => {
  const value = attributes.find(
    (attribute) =>
      attribute.type === 'JSXAttribute' && attribute.name?.name === 'type',
  )?.value;

  return value?.type === 'JSXExpressionContainer' ?
      value.expression?.value
    : value?.value;
};

const noRawFormControlRule: Rule.RuleModule = {
  create: (context) => ({
    'JSXOpeningElement[name.type="JSXIdentifier"][name.name=/^(?:button|input|label|select|textarea)$/]':
      (node: Rule.Node) => {
        const element = node as unknown as JsxOpeningElement;
        const {name} = element.name;

        if (name === 'input' && ALLOWED_INPUT_TYPES.has(getStaticType(element))) {
          return;
        }
        context.report({
          data: {name},
          messageId: name === 'input' ? 'noRawInput' : 'noRawFormControl',
          node,
        });
      },
  }),
  meta: {
    docs: {
      description: "Disallow raw form elements; use the project's form controls",
    },
    messages: {
      noRawFormControl:
        "Do not use a raw <{{name}}>. Use the project's control from the ui folder.",
      noRawInput:
        "Do not use a raw <input>. Use the project's control from the ui folder. Only a static type of `hidden`, `file` or `range` may stay raw.",
    },
    schema: [],
    type: 'problem',
  },
};

const plugin: ESLint.Plugin = {
  meta: {
    name: 'no-raw-form-control',
    version: '0.1.0',
  },
  rules: {
    'no-raw-form-control': noRawFormControlRule,
  },
};

export default plugin;
