import {isEvidence} from './contracts.js';
/** @typedef {import('./contracts.js').Evidence} Evidence */
/** @param {Evidence[]} records @param {{category:string,title:string,claim:string,source:string}} input @param {string} [id] @returns {Evidence[]} */
export function saveEvidence(records,input,id) {
 const old=records.find(item=>item.id===id);
 if(id && !old) throw new Error('Evidence no longer exists.');
 if(!old && records.length>=1000) throw new Error('Evidence library is full.');
 const now=Date.now();
 const item={id:old?.id || crypto.randomUUID(),category:input.category,title:input.title.trim(),claim:input.claim.trim(),source:input.source.trim(),created:old?.created ?? now,updated:Math.max(now,old?.created ?? now)};
 if(!isEvidence(item)) throw new Error('Enter valid evidence details.');
 return old ? records.map(record=>record.id===id?item:record) : [item,...records];
}
/** @param {Evidence[]} records @param {string} query @param {string} category */
export function searchEvidence(records,query,category) {
 const term=query.trim().toLowerCase();
 return records.filter(item=>(!category || item.category===category) && [item.title,item.claim,item.source].some(value=>value.toLowerCase().includes(term)));
}
