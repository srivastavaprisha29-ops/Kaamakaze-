import {isEvidence} from './contracts.js';
/** @typedef {import('./contracts.js').Evidence} Evidence */
/** @param {Evidence[]} records @param {{category:string,title:string,claim:string,source:string,technologies?:string,proficiency?:string,metric?:string,provenance?:string}} input @param {string} [id] @returns {Evidence[]} */
export function saveEvidence(records,input,id) {
 const old=records.find(item=>item.id===id);
 if(id && !old) throw new Error('Evidence no longer exists.');
 if(!old && records.length>=1000) throw new Error('Evidence library is full.');
 const now=Date.now();
 const item={id:old?.id || crypto.randomUUID(),category:input.category,title:input.title.trim(),claim:input.claim.trim(),source:input.source.trim(),technologies:(input.technologies||'').trim(),proficiency:input.proficiency||'',metric:(input.metric||'').trim(),provenance:input.provenance||'Self-reported',created:old?.created ?? now,updated:Math.max(now,old?.created ?? now)};
 if(!isEvidence(item)) throw new Error('Enter valid evidence details.');
 return old ? records.map(record=>record.id===id?item:record) : [item,...records];
}
/** @param {Evidence[]} records @param {string} query @param {string} category */
export function searchEvidence(records,query,category) {
 const term=query.trim().toLowerCase();
 return records.filter(item=>(!category || item.category===category) && [item.title,item.claim,item.source,item.technologies||'',item.metric||''].some(value=>value.toLowerCase().includes(term)));
}

/** @param {string} value */
function evidenceTokens(value) {
 return new Set(value.toLowerCase().match(/[a-z0-9+#.]{2,}/g) || []);
}
/** @param {Evidence[]} records @param {string} description */
export function rankEvidence(records,description) {
 const target=evidenceTokens(description);
 return records.map(item=>{
  const tokens=evidenceTokens(item.title+' '+item.claim+' '+(item.technologies||'')+' '+(item.metric||''));
  const matched=[...target].filter(word=>tokens.has(word)).sort();
  return {item,matched,score:target.size?matched.length/target.size:0};
 }).filter(result=>result.score>0).sort((a,b)=>b.score-a.score || a.item.id.localeCompare(b.item.id));
}
/** @param {Evidence[]} records @param {string} title @param {string} claim @param {string} [excludeId] */
export function duplicateEvidence(records,title,claim,excludeId) {
 const target=evidenceTokens(title+' '+claim);
 if(!target.size) return [];
 return records.filter(item=>{
  if(item.id===excludeId) return false;
  const tokens=evidenceTokens(item.title+' '+item.claim);
  const intersection=[...target].filter(word=>tokens.has(word)).length;
  return intersection/new Set([...target,...tokens]).size>=0.8;
 });
}

/** @param {Evidence[]} records @param {string[]} ids */
export function snapshotEvidence(records,ids) {
 const unique=[...new Set(ids)];
 if(unique.length>20) throw new Error('Select at most 20 evidence records.');
 return unique.map(id=>{
  const item=records.find(record=>record.id===id);
  if(!item) throw new Error('Selected evidence no longer exists.');
  return {...item};
 });
}
/** @param {Evidence[]} records */
export function evidenceNotes(records) {
 return records.map(item=>[item.title,item.claim,item.technologies && 'Technologies: '+item.technologies,item.metric && 'Reported outcome: '+item.metric].filter(Boolean).join('\n')).join('\n\n');
}

/** @param {string} text */
function numericTokens(text) { return new Set(text.match(/\d+(?:[.,]\d+)*(?:\s*%)?/g)?.map(x=>x.replace(/\s/g,''))||[]); }
/** @param {string} body @param {Evidence[]} records @param {string} [background] */
export function reviewClaims(body,records,background='') {
 const context=[background,evidenceNotes(records)].join('\n');
 const numbers=numericTokens(context);
 return body.split(/\r?\n/).map(line=>line.trim()).filter(line=>line.length>=20 && !line.includes('@')).slice(0,200).map(line=>{
  const matches=rankEvidence(records,line).filter(result=>result.score>=0.35).slice(0,3);
  const unmatchedNumbers=[...numericTokens(line)].filter(number=>!numbers.has(number));
  return {line,evidenceIds:matches.map(result=>result.item.id),unmatchedNumbers};
 });
}
