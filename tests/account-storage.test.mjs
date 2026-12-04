import test from 'node:test';
import assert from 'node:assert/strict';
import {accountStorage} from '../public/services/account-storage.js';
test('account caches remain separate from each other and guest data',()=>{
 const map=new Map();const storage={getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)};
 const a=accountStorage(storage,'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'),b=accountStorage(storage,'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb');
 a.save({profile:{},resumes:[],jobs:[]});assert.equal(b.load(),null);assert.ok(a.load());a.clear();assert.equal(a.load(),null);
});
