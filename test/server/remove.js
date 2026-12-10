import {once} from 'node:events';
import {test, stub} from 'supertape';
import wait from '@iocmd/wait';
import {errorEmitter, abortEmitter} from '../lib/emitters.js';
import connect from '../lib/connect.js';

test('operate: remove: error', async (t) => {
    const from = '/hello';
    const names = ['abc'];
    
    const {socket, done} = await connect({
        remy: errorEmitter,
    });
    
    socket.emit('operation', 'remove', from, names);
    const [id] = await once(socket, 'id');
    
    socket.emit(`${id}#start`);
    
    const [e] = await once(socket, `${id}#error`);
    
    done();
    
    const error = 'EACCES: /hello/abc';
    
    t.equal(e, error, 'should emit error');
    t.end();
});

test('operate: remove: abort', async (t) => {
    const from = '/hello';
    const names = ['abc'];
    
    const {socket, done} = await connect({
        remy: abortEmitter,
    });
    
    socket.emit('operation', 'remove', from, names);
    const [id] = await once(socket, 'id');
    
    socket.emit(`${id}#start`);
    const emit = socket.emit.bind(socket);
    
    await Promise.all([
        once(socket, `${id}#end`),
        wait(emit, `${id}#abort`),
    ]);
    
    done();
    
    t.pass('abort');
    t.end();
});

test('operate: remove: from: traversal outside root: should reject before calling remy', async (t) => {
    const from = '/../outside';
    const names = ['secret.txt'];
    const remy = stub(errorEmitter);
    
    const {socket, done} = await connect({
        root: '/some/root',
        remy,
    });
    
    socket.emit('operation', 'remove', from, names);
    const [id] = await once(socket, 'id');
    
    socket.emit(`${id}#start`);
    await once(socket, `${id}#error`);
    
    done();
    
    t.notCalled(remy, 'should not call remy with a path outside root');
    t.end();
});

test('operate: remove: names: traversal: should reject before calling remy', async (t) => {
    const from = '/hello';
    const names = ['../outside/secret.txt'];
    const remy = stub(errorEmitter);
    
    const {socket, done} = await connect({
        root: '/some/root',
        remy,
    });
    
    socket.emit('operation', 'remove', from, names);
    const [id] = await once(socket, 'id');
    
    socket.emit(`${id}#start`);
    await once(socket, `${id}#error`);
    
    done();
    
    t.notCalled(remy, 'should not call remy with unsafe names');
    t.end();
});
