import {isOpportunity} from './contracts.js';
import {analyzeResume} from './ats.js';
import {evidenceNotes} from './evidence.js';
export function saveOpportunity(records,input,id){
 const item={...input,id:id||crypto.randomUUID(),created:records.find(o=>o.id===id)?.created??Date.now()};
 if(!isOpportunity(item))throw new Error('Invalid opportunity');
 if(records.some(o=>o.id!==item.id&&o.url===item.url))throw new Error('Duplicate source URL');
 const next=[item,...records.filter(o=>o.id!==item.id)];if(next.length>1000)throw new Error('Opportunity limit');return next;
}
export function matchOpportunities(records,profile,evidence=[],query=''){
 const background=[...Object.values(profile),evidenceNotes(evidence)].join('\n'),q=query.trim().toLowerCase();
 return records.filter(o=>[o.role,o.company,o.location,o.description].join(' ').toLowerCase().includes(q)).map(item=>({item,analysis:analyzeResume(background,item.description)})).sort((a,b)=>(b.analysis.coverage??-1)-(a.analysis.coverage??-1)||b.item.created-a.item.created);
}
