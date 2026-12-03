import test from 'node:test';
import assert from 'node:assert/strict';
import { readConfig } from '../server/config.mjs';
import { observeRequest } from '../server/logging.mjs';
import { EventEmitter } from 'node:events';
test('configuration defaults and invalid values',()=>{
 assert.equal(readConfig({}).port,3000);
 assert.equal(readConfig({PORT:'0'}).port,0);
 for(const PORT of ['abc','-1','65536','1.5']) assert.throws(()=>readConfig({PORT}));
 assert.throws(()=>readConfig({NODE_ENV:'unknown'}));
 assert.throws(()=>readConfig({HOST:'0.0.0.0',OPENAI_API_KEY:'dummy'}),/loopback/);
});
test('request logs contain no request content or raw URL',()=>{
 const res=new EventEmitter();res.statusCode=200;res.setHeader=()=>{};
 const logs=[];
 observeRequest({url:'/private?secret=abc',headers:{authorization:'secret'}},res,'unknown',x=>logs.push(x));
 res.emit('finish');
 const entry=JSON.parse(logs[0]);
 assert.equal(entry.route,'unknown');
 assert.equal(entry.status,200);
 assert.doesNotMatch(logs[0],/secret|private|authorization/);
});
