import currify from 'currify';
import {tryCatch} from 'try-catch';
import {remy as _remy} from 'remy';
import {copymitter as _copymitter} from 'copymitter';
import {moveFiles} from '@cloudcmd/move-files';
import resolveRoot from './resolve-root.js';
import isSafeNames from './is-safe-names.js';
import __isRootWin32 from './is-root-win32.js';

const isString = (a) => typeof a === 'string';
const _isRootWin32 = currify(__isRootWin32);

const getPaths = (from, to) => {
    if (!isString(to))
        return [from];
    
    return [from, to];
};

const getRootError = (type) => `Could not ${type} from/to root on windows!`;

export default currify((type, overrides, id, root, socket, from, to, files) => {
    const {
        isRootWin32 = _isRootWin32,
    } = overrides;
    
    if (!isSafeNames(to) || !isSafeNames(files))
        return socket.emit(`${id}#error`, '"names" should contain only file names without path separators');
    
    const [error, resolved] = tryCatch(resolvePaths, from, to, root);
    
    if (error)
        return socket.emit(`${id}#error`, error.message);
    
    ({from, to} = resolved);
    
    if (getPaths(from, to).some(isRootWin32(root)))
        return socket.emit(`${id}#error`, getRootError(type));
    
    operate(type, id, socket, from, to, files, overrides);
});

function getOperation(type, overrides) {
    const {
        copymitter = _copymitter,
        remy = _remy,
    } = overrides;
    
    if (type === 'remove')
        return remy;
    
    if (type === 'move')
        return moveFiles;
    
    return copymitter;
}

function operate(type, id, socket, from, to, files, overrides) {
    const operate = getOperation(type, overrides);
    const operator = operate(from, to, files);
    const onPause = () => operator.pause();
    const onContinue = () => operator.continue();
    const onAbort = () => operator.abort();
    
    socket.on(`${id}#continue`, onContinue);
    socket.on(`${id}#abort`, onAbort);
    socket.on(`${id}#pause`, onPause);
    
    operator.on('file', (name) => {
        socket.emit(`${id}#file`, name);
    });
    
    operator.on('progress', (percent) => {
        socket.emit(`${id}#progress`, percent);
    });
    
    operator.on('error', (error, name) => {
        const msg = `${error.code}: ${error.path}`;
        
        socket.emit(`${id}#error`, msg, name);
    });
    
    operator.on('abort', () => {
        socket.emit(`${id}#end`);
        socket.removeListener(`${id}#pause`, onPause);
        socket.removeListener(`${id}#continue`, onContinue);
        socket.removeListener(`${id}#abort`, onAbort);
    });
    
    operator.on('end', () => {
        socket.emit(`${id}#end`);
        socket.removeListener(`${id}#pause`, onPause);
        socket.removeListener(`${id}#continue`, onContinue);
        socket.removeListener(`${id}#abort`, onAbort);
    });
}

const resolvePaths = (from, to, root) => ({
    from: resolveRoot(from, root),
    to: resolveRoot(to, root),
});
