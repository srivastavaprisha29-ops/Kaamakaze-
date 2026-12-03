import test from 'node:test';
import assert from 'node:assert/strict';
import {saveEvidence,snapshotEvidence,evidenceNotes} from '../public/services/evidence.js';
test('selected evidence snapshots are detached and omit private source references from generation notes',()=>{
 const records=saveEvidence([],{category:'Project',title:'Lab',claim:'Built a simulator',source:'private reference',technologies:'Python'});
 const snapshot=snapshotEvidence(records,[records[0].id,records[0].id]);
 assert.equal(snapshot.length,1);
 records[0].claim='Changed';
 assert.equal(snapshot[0].claim,'Built a simulator');
 assert.match(evidenceNotes(snapshot),/Python/);
 assert.doesNotMatch(evidenceNotes(snapshot),/private reference/);
 assert.throws(()=>snapshotEvidence(records,['missing']));
});
