// Deterministic lexical coverage, not a prediction of hiring outcomes.
const stop=new Set('the and for with from that this will have has are you your our job role work team ability skills experience required preferred strong excellent years year using use including into about their must should can who what all any'.split(' '));
export function terms(text){return [...new Set((String(text).toLowerCase().match(/[a-z][a-z0-9+#.-]*/g)||[]).map(t=>t.replace(/[.-]+$/,'')).filter(t=>t.length>=2&&!stop.has(t)))];}
export function analyzeResume(body,description,background=''){
 const target=terms(description).slice(0,500),actual=new Set(terms(body)),known=new Set(terms(background));
 const matched=target.filter(t=>actual.has(t)),missing=target.filter(t=>!actual.has(t));
 const headings=['experience','projects','skills','education'].filter(h=>new RegExp('^\\s*'+h+'\\s*:?\\s*$','im').test(body));
 return {coverage:target.length?Math.round(100*matched.length/target.length):null,matched,missing,supportedSuggestions:missing.filter(t=>known.has(t)),unverifiedSuggestions:missing.filter(t=>!known.has(t)),headings,wordCount:String(body).trim().split(/\s+/).filter(Boolean).length};
}
export function formatAnalysis(result){return ['Lexical job-description coverage: '+(result.coverage===null?'Not available':result.coverage+'%'),'Matched terms: '+(result.matched.join(', ')||'None'),'Missing terms: '+(result.missing.join(', ')||'None'),'Terms present in saved background (review before adding): '+(result.supportedSuggestions.join(', ')||'None'),'Terms not found in background (do not invent): '+(result.unverifiedSuggestions.join(', ')||'None'),'Recognized section headings: '+(result.headings.join(', ')||'None'),'Word count: '+result.wordCount,'This is a transparent lexical diagnostic, not an employer ATS score or hiring probability.'].join('\n');}

export function weightedRequirements(body,description,background=''){
 const actual=new Set(terms(body)),known=new Set(terms(background)),requirements=new Map();
 let weight=2;
 for(const line of String(description).split(/\r?\n/)){
  if(/^\s*(preferred|nice to have|desirable|bonus)\b/i.test(line))weight=1;
  else if(/^\s*(required|essential|minimum|must have)\b/i.test(line))weight=3;
  const local=/\b(must|required|essential)\b/i.test(line)?3:/\b(preferred|desirable|bonus|nice to have)\b/i.test(line)?1:weight;
  for(const term of terms(line).filter(t=>!['essential','minimum','desirable','bonus','nice','qualifications','requirements'].includes(t)))if(requirements.has(term)||requirements.size<500)requirements.set(term,Math.max(requirements.get(term)||0,local));
 }
 const items=[...requirements].map(([term,weight])=>({term,weight,status:actual.has(term)?'matched':known.has(term)?'background-only':'unverified'}));
 const total=items.reduce((s,i)=>s+i.weight,0),matched=items.filter(i=>i.status==='matched').reduce((s,i)=>s+i.weight,0);
 return {coverage:total?Math.round(100*matched/total):null,items:items.sort((a,b)=>b.weight-a.weight||a.term.localeCompare(b.term))};
}
export function formatWeighted(result){return ['Weighted lexical coverage: '+(result.coverage===null?'N/A':result.coverage+'%'),'Weights: required 3, ordinary 2, preferred 1 (heuristic).',...result.items.map(i=>i.term+' | weight '+i.weight+' | '+i.status),'Background-only terms require review; unverified terms must not be invented. Not an employer ATS score.'].join('\n');}
