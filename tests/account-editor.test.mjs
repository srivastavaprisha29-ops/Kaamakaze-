import test from 'node:test';
import assert from 'node:assert/strict';
import {createAccountEditor} from '../public/services/account-editor.js';
test('editor preserves draft and refuses synchronization after account change',async()=>{
 const id='aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';let identity=id,pushes=0;
 const map=new Map(),storage={getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)};
 const workspace={profile:{},resumes:[],jobs:[]};
 const client={pull:async()=>({accountId:id,revision:0,workspace:null}),status:async()=>({accountId:identity}),push:async()=>{pushes++;return {ok:true,revision:1};},reset(){}};
 const editor=createAccountEditor(client,storage);await editor.open();editor.edit(workspace);identity='other';await assert.rejects(editor.sync());assert.equal(pushes,0);editor.close();assert.equal((await editor.open()).draft.dirty,true);
});
