import test from 'node:test';
import assert from 'node:assert/strict';
import {saveEvidence,searchEvidence,rankEvidence} from '../public/services/evidence.js';
import {isEvidence} from '../public/services/contracts.js';
test('metadata persists and participates in search and ranking',()=>{
 const input={category:'Project',title:'Lab',claim:'Built a simulator',source:'repo',technologies:'Python Linux',proficiency:'Intermediate',metric:'20 ms measured latency',provenance:'Source referenced'};
 const [record]=saveEvidence([],input);
 assert.equal(record.metric,input.metric);
 assert.equal(record.proficiency,input.proficiency);
 assert.equal(searchEvidence([record],'Linux','').length,1);
 assert.equal(rankEvidence([record],'Python')[0].score,1);
 assert.equal(isEvidence({...record,proficiency:'Invalid'}),false);
 assert.equal(isEvidence({...record,metric:'x'.repeat(501)}),false);
});
