import {test} from 'supertape';
import {tryCatch} from 'try-catch';
import resolveRoot from '../../server/resolve-root.js';

test('resolve-root: non-string: passes through', (t) => {
    const names = ['a', 'b'];
    const result = resolveRoot(names, '/root');
    
    t.equal(result, names, 'should pass array through untouched');
    t.end();
});

test('resolve-root: inside root', (t) => {
    const result = resolveRoot('/sub/dir', '/root');
    
    t.equal(result, '/root/sub/dir', 'should join with root');
    t.end();
});

test('resolve-root: traversal escapes root: throws', (t) => {
    const [error] = tryCatch(resolveRoot, '/../outside', '/root');
    
    t.match(error.message, 'beyond root', 'should throw');
    t.end();
});

test('resolve-root: traversal collapses but stays inside root: ok', (t) => {
    const result = resolveRoot('/sub/../dir', '/root');
    
    t.equal(result, '/root/dir', 'should resolve inside root');
    t.end();
});
