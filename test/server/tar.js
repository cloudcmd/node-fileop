import {once} from 'node:events';
import {test, stub} from 'supertape';
import {errorEmitter} from '../lib/emitters.js';
import connect from '../lib/connect.js';

test('operate: tar: error', async (t) => {
    const from = '/hello';
    const to = '/world';
    const names = ['abc'];
    
    const {socket, done} = await connect({
        pack: errorEmitter,
    });
    
    socket.emit('operation', 'tar', from, to, names);
    const [id] = await once(socket, 'id');
    
    socket.emit(`${id}#start`);
    const [e] = await once(socket, `${id}#error`);
    
    done();
    
    const error = 'EACCES: /hello/abc';
    
    t.equal(e, error, 'should emit error');
    t.end();
});

test('operate: tar: error: root', async (t) => {
    const from = '/hello';
    const to = '/world';
    const names = ['abc'];
    const truth = stub().returns(true);
    const isRootWin32 = stub().returns(truth);
    
    const {socket, done} = await connect({
        isRootWin32,
    });
    
    socket.emit('operation', 'tar', from, to, names);
    const [id] = await once(socket, 'id');
    
    socket.emit(`${id}#start`);
    const [e] = await once(socket, `${id}#error`);
    
    done();
    
    const error = 'Could not pack from/to root on windows!';
    
    t.equal(e, error, 'should emit error');
    t.end();
});

test('operate: tar: traversal outside root: should reject before calling pack', async (t) => {
    const from = '/../outside';
    const to = '/world';
    const names = ['abc'];
    const pack = stub(errorEmitter);
    
    const {socket, done} = await connect({
        root: '/some/root',
        pack,
    });
    
    socket.emit('operation', 'tar', from, to, names);
    const [id] = await once(socket, 'id');
    
    socket.emit(`${id}#start`);
    await once(socket, `${id}#error`);
    
    done();
    
    t.notCalled(pack, 'should not call pack with a path outside root');
    t.end();
});

test('operate: tar: names: traversal: should reject before calling pack', async (t) => {
    const from = '/hello';
    const to = '/world';
    const names = ['../outside/secret.txt'];
    const pack = stub(errorEmitter);
    
    const {socket, done} = await connect({
        root: '/some/root',
        pack,
    });
    
    socket.emit('operation', 'tar', from, to, names);
    const [id] = await once(socket, 'id');
    
    socket.emit(`${id}#start`);
    await once(socket, `${id}#error`);
    
    done();
    
    t.notCalled(pack, 'should not call pack with unsafe names');
    t.end();
});
