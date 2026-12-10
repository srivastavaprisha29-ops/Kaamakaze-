import {isCommunication,isLearningTask} from './contracts.js';
import {conceptMatch,fitVectorMatcher} from './matching.js';
import {isOpportunity} from './contracts.js';
import {analyzeResume} from './ats.js';
import {evidenceNotes} from './evidence.js';
export function saveOpportunity(records,input,id){
 const item={...input,id:id||crypto.randomUUID(),created:records.find(o=>o.id===id)?.created??Date.now()};
 if(!isOpportunity(item))throw new Error('Invalid opportunity');
 if(records.some(o=>o.id!==item.id&&o.url===item.url))throw new Error('Duplicate source URL');
 const next=[item,...records.filter(o=>o.id!==item.id)];if(next.length>1000)throw new Error('Opportunity limit');return next;
}
export function matchOpportunities(records,profile,evidence=[],query='',mode='lexical'){
 const background=[...Object.values(profile),evidenceNotes(evidence)].join('\n'),q=query.trim().toLowerCase();
 const vector=mode==='vector'&&records.length?fitVectorMatcher(records.map(o=>o.description)):null;
 return records.filter(o=>[o.role,o.company,o.location,o.description].join(' ').toLowerCase().includes(q)).map(item=>({item,analysis:mode==='concept'||vector?{...conceptMatch(background,item.description),...(vector?{similarity:vector.score(background,item.description)}:{})}:analyzeResume(background,item.description)})).sort((a,b)=>(b.analysis.similarity??b.analysis.coverage??-1)-(a.analysis.similarity??a.analysis.coverage??-1)||b.item.created-a.item.created);
}

export function careerPlan(item,profile,evidence=[]){
 const analysis=matchOpportunities([item],profile,evidence)[0].analysis;
 return analysis.missing.slice(0,20).map(term=>({term,action:'Check whether '+term+' is a genuine requirement. If relevant, study fundamentals, build a small demonstrable exercise, and record evidence after completion.'}));
}
export function communicationDraft(item,profile,evidence=[],kind='cover'){
 const name=profile.name?.trim()||'[Your name]';
 if(kind==='followup')return 'Subject: Follow-up — '+item.role+'\n\nDear '+item.company+' hiring team,\n\nI am writing to ask about the status of my application for '+item.role+'. I remain interested in the opportunity and would appreciate any update you can share.\n\nThank you for your time.\n'+name;
 const matches=matchOpportunities([item],profile,evidence)[0].analysis.matched;
 const claims=evidence.filter(e=>analyzeResume(e.claim+' '+(e.technologies||''),item.description).matched.length).slice(0,3).map(e=>e.claim);
 return 'Dear '+item.company+' hiring team,\n\nI would like to apply for '+item.role+'.'+(matches.length?' My saved background includes relevant terms such as '+matches.slice(0,6).join(', ')+'.':'')+(claims.length?'\n\nRelevant work from my records:\n'+claims.join('\n'):'\n\n[Add a relevant example from your experience.]')+'\n\nThank you for considering my application.\n'+name;
}

export function saveCommunication(records,opportunityId,kind,body){const item={id:crypto.randomUUID(),opportunityId,kind,body:body.trim(),created:Date.now()};if(records.length>=1000||!isCommunication(item))throw new Error('Invalid communication');return [item,...records];}
export function saveLearningPlan(records,opportunityId,plan){const next=[...records];for(const entry of plan){if(next.some(x=>x.opportunityId===opportunityId&&x.term===entry.term))continue;const task={id:crypto.randomUUID(),opportunityId,term:entry.term,action:entry.action,done:false};if(!isLearningTask(task)||next.length>=1000)throw new Error('Invalid learning task');next.push(task);}return next;}
export function toggleLearning(records,id){if(!records.some(x=>x.id===id))throw new Error('Unknown task');return records.map(x=>x.id===id?{...x,done:!x.done}:x);}
