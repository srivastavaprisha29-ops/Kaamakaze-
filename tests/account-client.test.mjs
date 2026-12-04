import test from 'node:test';
import assert from 'node:assert/strict';
import {createAccountClient} from '../public/services/account.js';
const workspace={profile:{},resumes:[],jobs:[]};
test('sync requires explicit pull and rejects stale revisions',async()=>{
 const calls=[];const client=createAccountClient(async(path,options)=>{calls.push({path,options});return new Response(JSON.stringify(options.method==='PUT'?{conflict:true}:{revision:0,workspace:null,accountId:'a'}),{status:options.method==='PUT'?409:200});});
 await assert.rejects(client.push(workspace));await client.pull();
 assert.deepEqual(await client.push(workspace),{conflict:true});
 await assert.rejects(client.push(workspace));
 assert.equal(JSON.parse(calls[1].options.body).revision,0);
 assert.equal(calls[1].options.credentials,'same-origin');
});
test('invalid remote data never enables writes',async()=>{
 const client=createAccountClient(async()=>new Response(JSON.stringify({revision:1,workspace:{}})));
 await assert.rejects(client.pull());await assert.rejects(client.push(workspace));
});
