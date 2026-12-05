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
