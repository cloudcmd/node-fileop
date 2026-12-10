import {once} from 'node:events';
import {test, stub} from 'supertape';
import wait from '@iocmd/wait';
import connect from '../lib/connect.js';
import {
    endEmitter,
    errorEmitter,
    progressEmitter,
    fileEmitter,
} from '../lib/emitters.js';

test('operate: zip: error', async (t) => {
    const from = '/hello';
    const to = '/world';
    const names = ['abc'];
    
    const {socket, done} = await connect({
        pack: errorEmitter,
    });
    
    socket.emit('operation', 'zip', from, to, names);
    const [id] = await once(socket, 'id');
    
    socket.emit(`${id}#start`);
    const [e] = await once(socket, `${id}#error`);
    
    done();
    
    const error = 'EACCES: /hello/abc';
    
    t.equal(e, error, 'should emit error');
    t.end();
});

test('operate: zip: progress', async (t) => {
    const from = '/hello';
    const to = '/world';
    const names = ['abc'];
    
    const {socket, done} = await connect({
        pack: progressEmitter,
    });
    
    socket.emit('operation', 'zip', from, to, names);
    const [id] = await once(socket, 'id');
    
    socket.emit(`${id}#start`);
    const [percent] = await once(socket, `${id}#progress`);
    
    done();
    
    t.equal(percent, 100);
    t.end();
});

test('operate: zip: file', async (t) => {
    const from = '/hello';
    const to = '/world';
    const names = ['abc'];
    
    const {socket, done} = await connect({
        pack: fileEmitter,
    });
    
    socket.emit('operation', 'zip', from, to, names);
    const [id] = await once(socket, 'id');
    
    socket.emit(`${id}#start`);
    const [name] = await once(socket, `${id}#file`);
    
    done();
    
    t.equal(name, 'abc');
    t.end();
});

test('operate: zip: end', async (t) => {
    const from = '/hello';
    const to = '/world';
    const names = ['abc'];
    
    const {socket, done} = await connect({
        pack: endEmitter,
    });
    
    socket.emit('operation', 'zip', from, to, names);
    const [id] = await once(socket, 'id');
    
    socket.emit(`${id}#start`);
    await once(socket, `${id}#end`);
    
    done();
    
    t.pass('should emit end');
    t.end();
});

test('operate: zip: abort', async (t) => {
    const from = '/hello';
    const to = '/world';
    const names = ['abc'];
    
    const {socket, done} = await connect({
        pack: errorEmitter,
    });
    
    socket.emit('operation', 'zip', from, to, names);
    const [id] = await once(socket, 'id');
    
    const emit = socket.emit.bind(socket);
    
    await Promise.all([
        wait(500, emit, `${id}#start`),
        wait(1000, emit, `${id}#abort`),
        once(socket, `${id}#end`),
    ]);
    
    done();
    
    t.pass('should emit end');
    t.end();
});

test('operate: zip: traversal outside root: should reject before calling pack', async (t) => {
    const from = '/../outside';
    const to = '/world';
    const names = ['abc'];
    const pack = stub(errorEmitter);
    
    const {socket, done} = await connect({
        root: '/some/root',
        pack,
    });
    
    socket.emit('operation', 'zip', from, to, names);
    const [id] = await once(socket, 'id');
    
    socket.emit(`${id}#start`);
    await once(socket, `${id}#error`);
    
    done();
    
    t.notCalled(pack, 'should not call pack with a path outside root');
    t.end();
});

test('operate: zip: names: traversal: should reject before calling pack', async (t) => {
    const from = '/hello';
    const to = '/world';
    const names = ['../outside/secret.txt'];
    const pack = stub(errorEmitter);
    
    const {socket, done} = await connect({
        root: '/some/root',
        pack,
    });
    
    socket.emit('operation', 'zip', from, to, names);
    const [id] = await once(socket, 'id');
    
    socket.emit(`${id}#start`);
    await once(socket, `${id}#error`);
    
    done();
    
    t.notCalled(pack, 'should not call pack with unsafe names');
    t.end();
});
