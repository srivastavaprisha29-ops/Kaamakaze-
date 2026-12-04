import test from 'node:test';
import assert from 'node:assert/strict';
import {createAccountDraft} from '../public/services/account-draft.js';
const id='aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',other='bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb';
const ws=name=>({profile:{name},resumes:[],jobs:[]});
test('dirty drafts survive refresh and detect conflicts',()=>{
 const map=new Map(),storage={getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)};
 const a=createAccountDraft(storage,id);
 a.initialize({accountId:id,revision:1,workspace:ws('remote')});
 const sent=a.edit(ws('first'));a.edit(ws('second'));
 assert.equal(a.acknowledge(sent,2).dirty,true);
 assert.equal(a.read().workspace.profile.name,'second');
 assert.equal(a.initialize({accountId:id,revision:3,workspace:ws('other')}).conflict,true);
 assert.equal(a.read().workspace.profile.name,'second');
 assert.equal(createAccountDraft(storage,other).read(),null);
 assert.throws(()=>a.initialize({accountId:other,revision:3,workspace:ws('other')}));
});
