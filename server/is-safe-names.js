const isString = (a) => typeof a === 'string';

const isSafeName = (name) => {
    if (!isString(name) || !name)
        return false;
    
    if (name === '.' || name === '..')
        return false;
    
    return !/[/\\\0]/.test(name);
};

export default function isSafeNames(value) {
    if (!Array.isArray(value))
        return true;
    
    return value.every(isSafeName);
}
