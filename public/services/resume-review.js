import {reviewClaims} from './evidence.js';
import {analyzeResume} from './ats.js';
export function compareVersions(previous,current,description){
 const lines=s=>String(s).split(/\n/).map(x=>x.trim()).filter(Boolean);
 const counts=s=>{const m=new Map();for(const l of lines(s))m.set(l,(m.get(l)||0)+1);return m;};
 const diff=(a,b)=>{const m=counts(b);return lines(a).filter(l=>{const n=m.get(l)||0;if(n){m.set(l,n-1);return false;}return true;});};
 const before=analyzeResume(previous,description),after=analyzeResume(current,description);
 return {added:diff(current,previous),removed:diff(previous,current),before:before.coverage,after:after.coverage};
}
export function inspectResume(body,records=[],background=''){
 const lines=String(body).split(/\n/),nonempty=lines.filter(l=>l.trim()),warnings=[];
 if(!nonempty.length)warnings.push('Resume is empty.');
 if(nonempty.some(l=>l.length>180))warnings.push('Some lines exceed 180 characters; review readability.');
 if(nonempty.some(l=>/\t|\|/.test(l)))warnings.push('Tabs or pipe separators may complicate text extraction.');
 if(new Set(nonempty.map(l=>l.trim())).size<nonempty.length)warnings.push('Repeated lines detected.');
 const analysis=analyzeResume(body,'');if(!analysis.headings.length)warnings.push('No standard standalone section headings recognized.');
 return {warnings,claims:reviewClaims(body,records,background).filter(c=>c.unmatchedNumbers.length>0)};
}
export function formatReview(review){return ['Formatting observations:',...review.warnings.map(w=>'- '+w),...(review.warnings.length?[]:['No heuristic formatting warnings.']),'Numerical claims requiring review:',...review.claims.map(c=>c.line+' [unmatched: '+c.unmatchedNumbers.join(', ')+']'),...(review.claims.length?[]:['No unmatched numerical tokens detected.']),'Heuristic review only; not factual verification or PDF parsing.'].join('\n');}

export function releaseChecklist(body,description,records=[],background=''){const review=inspectResume(body,records,background),analysis=analyzeResume(body,description,background);const lines=String(body).split(/\r?\n/).map(x=>x.trim()).filter(Boolean);return [{label:'Nonempty resume',pass:lines.length>0},{label:'Recognized section headings',pass:analysis.headings.length>0},{label:'Contact email present',pass:/[\w.+-]+@[\w.-]+\.[a-z]{2,}/i.test(body)},{label:'Formatting warnings reviewed',pass:review.warnings.length===0},{label:'Numerical claims require no unmatched-token review',pass:review.claims.length===0},{label:'Target description supplied',pass:Boolean(description.trim())}];}
export function formatChecklist(items){return ['Resume preflight (advisory, not employer ATS certification)',...items.map(x=>(x.pass?'PASS: ':'REVIEW: ')+x.label),'Verify facts, contact details and exported PDF manually before submission.'].join('\n');}
