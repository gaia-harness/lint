import {RuleTester} from 'eslint';
import {describe, it} from 'vitest';
import plugin from './no-literal-ui-attribute.js';

RuleTester.describe = describe;
RuleTester.it = it;

const ruleTester = new RuleTester({
  languageOptions: {parserOptions: {ecmaFeatures: {jsx: true}}},
});

const errors = [{messageId: 'noLiteralUiAttribute'}];

ruleTester.run('no-literal-ui-attribute', plugin.rules!['no-literal-ui-attribute'], {
  valid: [
    '<img alt="" />',
    '<img alt />',
    "<img alt={t('cat')} />",
    '<img alt={alt} />',
    '<p data-slot="Hello there" />',
    // A string that is only compared is not the rendered text.
    "<p title={size === 'large' ? t('a') : t('b')} />",
    // Capitals, digits and symbols, as i18next/no-literal-string allows.
    '<input placeholder="USD" />',
    '<input placeholder="0.00" />',
    '<p title={`${a} / ${b}`} />',
  ],
  invalid: [
    {code: '<img alt="A cat" />', errors},
    {code: '<button aria-label="Close" />', errors},
    {code: '<input placeholder="Your name" />', errors},
    {code: '<Document title="Error" />', errors},
    {code: '<p title="閉じる" />', errors},
    {code: "<p title={'Close'} />", errors},
    {code: '<p title={`Close ${name}`} />', errors},
    {code: "<p title={open ? 'Close' : t('open')} />", errors},
    {code: "<p title={label ?? 'Close'} />", errors},
  ],
});
