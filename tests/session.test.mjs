import test from 'node:test';
import assert from 'node:assert/strict';
import {createSessionStore,sessionCookie} from '../server/auth/session.mjs';
test('opaque sessions isolate users, expire and revoke',()=>{
 let time=0;
 const store=createSessionStore({now:()=>time,ttl:100});
 const a=store.issue('a'),b=store.issue('b');
 assert.notEqual(a,b);assert.equal(store.resolve(a).userId,'a');
 assert.equal(store.resolve(b).userId,'b');
 store.revokeUser('a');assert.equal(store.resolve(a),null);
 time=100;assert.equal(store.resolve(b),null);
});
test('capacity is bounded and cookie defaults are restrictive',()=>{
 const store=createSessionStore({maxSessions:1});
 const token=store.issue('a');
 assert.throws(()=>store.issue('b'));
 assert.match(sessionCookie(token),/HttpOnly; SameSite=Strict; Max-Age=28800; Secure$/);
 assert.throws(()=>sessionCookie('bad; injected'));
 store.revoke(token);assert.equal(store.resolve(token),null);
});
