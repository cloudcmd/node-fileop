import {test} from 'supertape';
import isSafeNames from '../../server/is-safe-names.js';

test('is-safe-names: non-array: passes', (t) => {
    t.ok(isSafeNames('/some/path'), 'should pass a plain string through');
    t.end();
});

test('is-safe-names: undefined: passes', (t) => {
    t.ok(isSafeNames(undefined), 'should pass undefined through');
    t.end();
});

test('is-safe-names: array of safe names: ok', (t) => {
    t.ok(isSafeNames(['a.txt', 'my file', '..hidden']), 'should accept safe names');
    t.end();
});

test('is-safe-names: array with traversal: rejects', (t) => {
    t.notOk(isSafeNames(['../outside/secret.txt']), 'should reject traversal');
    t.end();
});

test('is-safe-names: array with absolute path: rejects', (t) => {
    t.notOk(isSafeNames(['/etc/passwd']), 'should reject absolute path');
    t.end();
});

test('is-safe-names: array with dotdot: rejects', (t) => {
    t.notOk(isSafeNames(['..']), 'should reject ..');
    t.end();
});

test('is-safe-names: array with empty string: rejects', (t) => {
    t.notOk(isSafeNames(['']), 'should reject empty name');
    t.end();
});
