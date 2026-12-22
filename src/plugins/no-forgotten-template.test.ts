import {RuleTester} from 'eslint';
import {describe, it} from 'vitest';
import plugin from './no-forgotten-template.js';

RuleTester.describe = describe;
RuleTester.it = it;

const ruleTester = new RuleTester();
const errors = [{messageId: 'noForgottenTemplate'}];

ruleTester.run('no-forgotten-template', plugin.rules!['no-forgotten-template'], {
  valid: [
    'const name = 1; const a = `Hi ${name}`;',
    // Shell and GitHub Actions text: no such variable in this file.
    "const a = 'echo ${HOME}';",
    "const a = '${files[@]}';",
    "const a = '${1:-main}';",
    "const a = '${{ github.ref }}';",
    // A global is not a variable the author declared.
    "const a = '${process}';",
    // Declared, but not visible from here.
    "const f = () => { const name = 1; return name; }; const a = '${name}';",
    "const name = 1; const a = '$name {name}';",
  ],
  invalid: [
    {code: "const name = 1; const a = 'Hi ${name}';", errors},
    {code: "const user = {}; const a = 'Hi ${user.name}';", errors},
    {code: "const f = (count) => 'Total: ${ count + 1 }';", errors},
    {code: "import {name} from 'x'; const f = () => '${HOME}/${name}';", errors},
    {code: "class A { b() { return '${this.c}'; } }", errors},
  ],
});
