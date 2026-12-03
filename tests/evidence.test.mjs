import test from 'node:test';
import assert from 'node:assert/strict';
import {saveEvidence,searchEvidence} from '../public/services/evidence.js';
import {isWorkspace} from '../public/services/contracts.js';
test('evidence records validate, update and search without duplicate IDs',()=>{
 const input={category:'Project',title:'Network lab',claim:'Built a lab',source:'repo'};
 const records=saveEvidence([],input);
 const updated=saveEvidence(records,{...input,title:'Network simulator'},records[0].id);
 assert.equal(updated.length,1);
 assert.equal(updated[0].id,records[0].id);
 assert.equal(searchEvidence(updated,'simulator','Project').length,1);
 assert.equal(searchEvidence(updated,'simulator','Award').length,0);
 assert.throws(()=>saveEvidence([], {...input,claim:''}));
 const base={profile:{},resumes:[],jobs:[]};
 assert.equal(isWorkspace(base),true);
 assert.equal(isWorkspace({...base,evidence:updated}),true);
 assert.equal(isWorkspace({...base,evidence:[...updated,...updated]}),false);
});
