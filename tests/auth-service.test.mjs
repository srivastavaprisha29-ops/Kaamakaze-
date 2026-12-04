import test from 'node:test';
import assert from 'node:assert/strict';
import {openWorkspaceDatabase} from '../server/db/workspaces.mjs';
import {createAuthService} from '../server/auth/service.mjs';
test('registration, case insensitive identity, login and logout',async()=>{
 const db=openWorkspaceDatabase();
 try{const auth=await createAuthService(db);const password='a strong test password';
 const account=await auth.register('Alice',password,'local');
 assert.ok(account.id);
 assert.equal(await auth.register('alice',password,'local'),null);
 assert.equal(await auth.login('alice','wrong test password','local'),null);
 const token=await auth.login('ALICE',password,'local');
 assert.equal(auth.authenticate(token),account.id);
 auth.logout(token);assert.equal(auth.authenticate(token),null);
 assert.equal(await auth.login('unknown',password,'local'),null);
 }finally{db.close();}
});
