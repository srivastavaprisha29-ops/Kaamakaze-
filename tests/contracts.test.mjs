import test from 'node:test';
import assert from 'node:assert/strict';
import {isKaiRequest,isKaiResponse} from '../public/services/contracts.js';
test('shared API contracts reject invalid inputs',()=>{
 const input={role:'Intern',description:'Build tools',profile:{projects:'Built a tool'}};
 assert.equal(isKaiRequest(input),true);
 for(const invalid of [{...input,role:''},{...input,role:'a'.repeat(121)},{...input,profile:{name:'A'}},{...input,profile:{projects:12}}]) assert.equal(isKaiRequest(invalid),false);
 assert.equal(isKaiResponse({body:'Resume',sources:['projects']}),true);
 assert.equal(isKaiResponse({body:' ',sources:[]}),false);
});
