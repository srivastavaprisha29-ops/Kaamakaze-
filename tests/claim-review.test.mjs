import test from 'node:test';
import assert from 'node:assert/strict';
import {reviewClaims} from '../public/services/evidence.js';
test('claim review flags unmatched numbers and provides advisory evidence associations',()=>{
 const records=[{id:'a',title:'Network simulator',claim:'Built Python network simulator',metric:'20 ms latency'}];
 const result=reviewClaims('Built Python network simulator with 99% accuracy\nMeasured latency of 20 ms',records);
 assert.deepEqual(result[0].evidenceIds,['a']);
 assert.deepEqual(result[0].unmatchedNumbers,['99%']);
 assert.deepEqual(result[1].unmatchedNumbers,[]);
});
