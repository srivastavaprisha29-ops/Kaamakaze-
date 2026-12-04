import test from 'node:test';
import assert from 'node:assert/strict';
import {hashPassword,verifyPassword} from '../server/auth/password.mjs';
import {createAttemptLimiter} from '../server/auth/attempts.mjs';
test('salted password hashes verify only matching credentials',async()=>{
 const password='a long test password';
 const a=await hashPassword(password),b=await hashPassword(password);
 assert.notEqual(a,b);assert.equal(await verifyPassword(password,a),true);
 assert.equal(await verifyPassword('a wrong test password',a),false);
 assert.equal(await verifyPassword(password,'invalid'),false);
 await assert.rejects(hashPassword('short'));
});
test('attempt limiter bounds attempts, keys and time windows',()=>{
 let time=0;const limiter=createAttemptLimiter({now:()=>time,limit:2,capacity:1,windowMs:100});
 assert.equal(limiter.take('a'),true);assert.equal(limiter.take('a'),true);
 assert.equal(limiter.take('a'),false);assert.equal(limiter.take('b'),false);
 time=100;assert.equal(limiter.take('b'),true);
});
