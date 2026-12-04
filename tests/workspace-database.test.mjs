import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {openWorkspaceDatabase} from '../server/db/workspaces.mjs';
const workspace=name=>({profile:{name},resumes:[],jobs:[]});
test('account isolation, optimistic revisions and deletion',()=>{
 const db=openWorkspaceDatabase();
 try{
 db.createAccount('a');db.createAccount('b');
 assert.deepEqual(db.write('a',0,workspace('A')),{ok:true,revision:1});
 assert.equal(db.read('b'),null);
 assert.equal(db.write('a',0,workspace('stale')).ok,false);
 assert.equal(db.write('a',1,workspace('A2')).revision,2);
 assert.equal(db.write('a',1,workspace('stale')).ok,false);
 assert.equal(db.read('a').workspace.profile.name,'A2');
 assert.throws(()=>db.write('missing',0,workspace('X')));
 assert.throws(()=>db.write('a',2,{}));
 db.deleteAccount('a');assert.equal(db.read('a'),null);
 }finally{db.close();}
});
test('database persists across reopen',()=>{
 const dir=mkdtempSync(join(tmpdir(),'kaamakaze-db-'));const path=join(dir,'workspace.sqlite');
 try{let db=openWorkspaceDatabase(path);db.createAccount('a');db.write('a',0,workspace('A'));db.close();db=openWorkspaceDatabase(path);try{assert.equal(db.read('a').revision,1);}finally{db.close();}}finally{rmSync(dir,{recursive:true,force:true});}
});
