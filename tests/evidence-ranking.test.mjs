import test from 'node:test';
import assert from 'node:assert/strict';
import {rankEvidence,duplicateEvidence} from '../public/services/evidence.js';
const records=[{id:'a',title:'Python network lab',claim:'Built Linux tools'},{id:'b',title:'Design',claim:'Created graphics'}];
test('ranking exposes matched terms and excludes unrelated records',()=>{
 const results=rankEvidence(records,'Python Linux');
 assert.equal(results.length,1);
 assert.equal(results[0].score,1);
 assert.deepEqual(results[0].matched,['linux','python']);
 assert.deepEqual(rankEvidence(records,''),[]);
});
test('duplicates are advisory and exclude the edited record',()=>{
 assert.deepEqual(duplicateEvidence(records,'Python network lab','Built Linux tools').map(x=>x.id),['a']);
 assert.deepEqual(duplicateEvidence(records,'Python network lab','Built Linux tools','a'),[]);
});
