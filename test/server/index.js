import process from 'node:process';
import path, {dirname} from 'node:path';
import fs from 'node:fs';
import net from 'node:net';
import {fileURLToPath} from 'node:url';
import {test} from 'supertape';
import connect from '../lib/connect.js';

function rawGet(host, path) {
    return new Promise((resolve, reject) => {
        const [hostname, port] = host.split(':');
        const socket = net.connect(Number(port), hostname, () => {
            socket.write(`GET ${path} HTTP/1.1\r\nHost: ${host}\r\nConnection: close\r\n\r\n`);
        });
        
        let data = '';
        
        socket.on('data', (chunk) => {
            data += chunk;
        });
        
        socket.on('error', reject);
        
        socket.on('end', () => {
            const [statusLine] = data.split('\r\n\r\n');
            const [, status] = /HTTP\/1\.1 (\d+)/.exec(statusLine) || [];
            
            resolve({
                status: Number(status),
            });
        });
    });
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const getName = (dist) => path.join(__dirname, '../../', dist, 'fileop.js');

test('fileop: static', async (t) => {
    const {url, done} = await connect();
    const {default: fetch} = await import('node-fetch');
    const res = await fetch(`${url}/fileop.js`);
    const text = await res.text();
    const name = getName('dist');
    
    const file = fs.readFileSync(name, 'utf8');
    
    done();
    
    t.equal(text, file);
    t.end();
});

test('fileop: static: dev', async (t) => {
    const {NODE_ENV} = process.env;
    
    process.env.NODE_ENV = 'development';
    
    const {url, done} = await connect();
    const {default: fetch} = await import('node-fetch');
    const res = await fetch(`${url}/fileop.js`);
    const text = await res.text();
    const name = getName('dist-dev');
    const file = fs.readFileSync(name, 'utf8');
    
    done();
    process.env.NODE_ENV = NODE_ENV;
    
    t.equal(text, file);
    t.end();
});

test('fileop: static: 404', async (t) => {
    const {url, done} = await connect();
    const {default: fetch} = await import('node-fetch');
    const {status} = await fetch(`${url}/hello.txt`);
    
    done();
    
    t.equal(status, 404);
    t.end();
});

test('fileop: static: path resolving to the root directory itself should be forbidden', async (t) => {
    const {host, done} = await connect();
    const {status} = await rawGet(host, '/fileop/a/..');
    
    done();
    
    t.equal(status, 403);
    t.end();
});
