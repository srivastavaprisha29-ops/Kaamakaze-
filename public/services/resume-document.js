const headings=new Set(['experience','work experience','professional experience','projects','skills','technical skills','education','additional background','certifications','awards','research','summary','professional summary']);
export function parseResumeDocument(body){
 const intro=[],sections=[];let current=null;
 for(const line of String(body).split(/\r?\n/)){const trimmed=line.trim();if(!trimmed)continue;const key=trimmed.replace(/:$/,'').toLowerCase();if(headings.has(key)){current={heading:trimmed.replace(/:$/,''),lines:[]};sections.push(current);}else (current?current.lines:intro).push(trimmed);}
 return {intro,sections};
}
export function serializeResumeDocument(doc){return [...doc.intro,...doc.sections.flatMap(s=>['',s.heading,...s.lines])].join('\n').trim();}
export function renderResumeDocument(container,doc,template='classic'){
 if(!['classic','compact'].includes(template))throw new Error('Unknown template');
 const owner=container.ownerDocument;container.replaceChildren();container.className='resume-document resume-template-'+template;
 const append=(parent,tag,value)=>{const node=owner.createElement(tag);node.textContent=value;parent.append(node);return node;};
 doc.intro.forEach((line,i)=>append(container,i===0?'h1':'p',line));
 for(const section of doc.sections){const group=owner.createElement('section');append(group,'h2',section.heading);for(const line of section.lines)append(group,'p',line);container.append(group);}
}

export function moveSection(doc,index,delta){
 if(!Number.isInteger(index)||![-1,1].includes(delta)||index<0||index>=doc.sections.length)throw new Error('Invalid section move');
 const next=structuredClone(doc),to=index+delta;if(to<0||to>=next.sections.length)return next;
 [next.sections[index],next.sections[to]]=[next.sections[to],next.sections[index]];return next;
}
export function updateSection(doc,index,heading,body){
 if(!Number.isInteger(index)||index<0||index>=doc.sections.length||!headings.has(heading.trim().toLowerCase())||body.length>30000)throw new Error('Invalid section');
 const next=structuredClone(doc);next.sections[index]={heading:heading.trim(),lines:body.split(/\r?\n/).map(l=>l.trim()).filter(Boolean)};return next;
}
export function addSection(doc,heading){if(!headings.has(heading.trim().toLowerCase())||doc.sections.length>=100)throw new Error('Invalid section');return {...structuredClone(doc),sections:[...structuredClone(doc.sections),{heading:heading.trim(),lines:[]}]};}
export const sectionHeadings=[...headings];

// Standalone, editable HTML document; no external resources or executable content.
export function exportResumeHTML(doc,template='classic'){if(!['classic','compact'].includes(template))throw new Error('Unknown template');const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));const tag=(t,s)=>'<'+t+'>'+escape(s)+'</'+t+'>';const intro=doc.intro.map((s,i)=>tag(i?'p':'h1',s)).join('');const sections=doc.sections.map(s=>'<section>'+tag('h2',s.heading)+s.lines.map(l=>tag('p',l)).join('')+'</section>').join('');return '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'"><title>Resume</title><style>body{font-family:Arial,sans-serif;max-width:180mm;margin:12mm auto;padding:0 8mm;color:#111;background:#fff;font-size:'+(template==='compact'?'10':'11')+'pt;line-height:1.35}h1{font-size:20pt}h2{font-size:13pt;border-bottom:1px solid #aaa;break-after:avoid}p{margin:3pt 0;overflow-wrap:anywhere} @page{size:A4;margin:12mm}@media print{body{margin:0;padding:0;max-width:none}}</style></head><body>'+intro+sections+'</body></html>';}
