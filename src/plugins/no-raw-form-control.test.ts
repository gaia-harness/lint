import {RuleTester} from 'eslint';
import {describe, it} from 'vitest';
import plugin from './no-raw-form-control.js';

RuleTester.describe = describe;
RuleTester.it = it;

const ruleTester = new RuleTester({
  languageOptions: {parserOptions: {ecmaFeatures: {jsx: true}}},
});

ruleTester.run('no-raw-form-control', plugin.rules!['no-raw-form-control'], {
  valid: [
    '<Button />',
    '<Form.input />',
    '<form />',
    '<input type="hidden" />',
    '<input name="a" type="file" />',
    "<input type={'range'} />",
  ],
  invalid: [
    ...['button', 'label', 'select', 'textarea'].map((name) => ({
      code: `<${name} />`,
      errors: [{data: {name}, messageId: 'noRawFormControl'}],
    })),
    {code: '<input />', errors: [{messageId: 'noRawInput'}]},
    {code: '<input type="text" />', errors: [{messageId: 'noRawInput'}]},
    // A type only known at runtime can be anything.
    {code: '<input type={type} />', errors: [{messageId: 'noRawInput'}]},
    {code: '<input {...props} />', errors: [{messageId: 'noRawInput'}]},
    // The allowance is for `input`; `type` means nothing on the others.
    {code: '<button type="hidden" />', errors: [{messageId: 'noRawFormControl'}]},
  ],
});
