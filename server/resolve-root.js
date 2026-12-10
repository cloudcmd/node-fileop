import {sep} from 'node:path';
import {webToWin} from 'mellow';

const isString = (a) => typeof a === 'string';

export default function resolveRoot(pathArg, root) {
    if (!isString(pathArg))
        return pathArg;
    
    const resolved = webToWin(pathArg, root);
    const rootSep = root.endsWith(sep) ? '' : sep;
    
    if (resolved !== root && !resolved.startsWith(root + rootSep))
        throw Error(`Path ${resolved} beyond root ${root}!`);
    
    return resolved;
}
