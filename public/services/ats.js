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
