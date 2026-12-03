import test from 'node:test';
import assert from 'node:assert/strict';
import {localDraft,newResume} from '../public/services/resume.js';
import {upsertJob} from '../public/services/applications.js';
import {isWorkspace} from '../public/services/contracts.js';
test('native modules expose working domain services',()=>{
 const draft=localDraft({projects:'Built a tool'},{role:'Intern',description:'Tool'});
 const resume=newResume(draft,{role:'Intern',description:'Tool'});
 assert.equal(isWorkspace({profile:{},resumes:[resume],jobs:[]}),true);
 assert.equal(upsertJob([],{id:'a'}).length,1);
});
