import currify from 'currify';
import {tryCatch} from 'try-catch';
import {onezip} from 'onezip';
import jaguar from 'jaguar';
import resolveRoot from './resolve-root.js';
import isSafeNames from './is-safe-names.js';
import __isRootWin32 from './is-root-win32.js';

const _isRootWin32 = currify(__isRootWin32);
const WIN32_ROOT_MSG = 'Could not pack from/to root on windows!';

export default (type, id, root, socket, from, to, files, overrides) => {
    const {
        isRootWin32 = _isRootWin32,
    } = overrides;
    
    if (!isSafeNames(files))
        return socket.emit(`${id}#error`, '"names" should contain only file names without path separators');
    
    const [error, resolved] = tryCatch(resolvePaths, from, to, root);
    
    if (error)
        return socket.emit(`${id}#error`, error.message);
    
    ({from, to} = resolved);
    
    if (![from, to].some(isRootWin32(root)))
        return operate(type, id, socket, from, to, files, overrides);
    
    socket.emit(`${id}#error`, WIN32_ROOT_MSG);
};

function getOperation(type, overrides = {}) {
    const {pack} = overrides;
    
    if (type === 'tar')
        return (pack || jaguar.pack);
    
    return (pack || onezip.pack);
}

function operate(type, id, socket, from, to, files, overrides) {
    const operate = getOperation(type, overrides);
    const operator = operate(from, to, files);
    
    operator.on('file', (name) => {
        socket.emit(`${id}#file`, name);
    });
    
    operator.on('progress', (percent) => {
        socket.emit(`${id}#progress`, percent);
    });
    
    operator.on('error', (error, name) => {
        const msg = error.code + ': ' + error.path;
        const onAbort = () => {
            operator.abort();
            socket.removeListener(`${id}#abort`, onAbort);
        };
        
        socket.emit(`${id}#error`, msg, name);
        socket.on(`${id}#abort`, onAbort);
    });
    
    operator.on('end', () => {
        socket.emit(`${id}#end`);
    });
}

const resolvePaths = (from, to, root) => ({
    from: resolveRoot(from, root),
    to: resolveRoot(to, root),
});
