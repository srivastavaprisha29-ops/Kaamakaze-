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

export function exportResumeDOCX(doc){
 const enc=new TextEncoder(),xml=s=>String(s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g,'').replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));
 const para=(s,size,bold=false)=>'<w:p><w:r><w:rPr>'+ (bold?'<w:b/>':'')+'<w:sz w:val="'+size+'"/></w:rPr><w:t xml:space="preserve">'+xml(s)+'</w:t></w:r></w:p>';
 const files={'[Content_Types].xml':'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>','_rels/.rels':'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>','word/document.xml':'<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>'+doc.intro.map((s,i)=>para(s,i?22:36,!i)).join('')+doc.sections.map(s=>para(s.heading,26,true)+s.lines.map(l=>para(l,22)).join('')).join('')+'<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="720" w:right="720" w:bottom="720" w:left="720"/></w:sectPr></w:body></w:document>'};
 const chunks=[],central=[];let offset=0;const header=(n)=>{const bytes=new Uint8Array(n),v=new DataView(bytes.buffer);return {bytes,u16:(i,x)=>v.setUint16(i,x,true),u32:(i,x)=>v.setUint32(i,x,true)};};
 const crc=bytes=>{let c=0xffffffff;for(const x of bytes){c^=x;for(let j=0;j<8;j++)c=(c>>>1)^((c&1)?0xedb88320:0);}return (c^0xffffffff)>>>0;};
 for(const [name,value] of Object.entries(files)){const n=enc.encode(name),data=enc.encode(value),sum=crc(data),h=header(30),z=header(46);h.u32(0,0x04034b50);h.u16(4,20);h.u32(14,sum);h.u32(18,data.length);h.u32(22,data.length);h.u16(26,n.length);z.u32(0,0x02014b50);z.u16(4,20);z.u16(6,20);z.u32(16,sum);z.u32(20,data.length);z.u32(24,data.length);z.u16(28,n.length);z.u32(42,offset);chunks.push(h.bytes,n,data);central.push(z.bytes,n);offset+=30+n.length+data.length;}
 const end=header(22);end.u32(0,0x06054b50);end.u16(8,3);end.u16(10,3);end.u32(12,central.reduce((a,x)=>a+x.length,0));end.u32(16,offset);return new Blob([...chunks,...central,end.bytes],{type:'application/vnd.openxmlformats-officedocument.wordprocessingml.document'});
}

/** Direct PDF export for printable ASCII text. Reject unsupported glyphs rather than silently losing content. */
export function exportResumePDF(doc){
 const lines=[...doc.intro.map((text,i)=>({text,size:i?11:18})),...doc.sections.flatMap(s=>[{text:s.heading,size:14},...s.lines.map(text=>({text,size:11}))])];
 const pages=[[]];let y=790;
 for(const {text,size} of lines){if(/[^\x20-\x7e]/.test(text))throw new Error('Direct PDF supports ASCII only; use Print / Save as PDF for Unicode.');const max=Math.floor(490/(size*0.65));let remaining=text;do{let n=remaining.length<=max?remaining.length:remaining.lastIndexOf(' ',max);if(n<=0)n=Math.min(max,remaining.length);const part=remaining.slice(0,n);remaining=remaining.slice(n).trimStart();if(y<48){pages.push([]);y=790;}pages.at(-1).push('BT /F1 '+size+' Tf 1 0 0 1 48 '+y+' Tm ('+part.replace(/[\\()]/g,c=>'\\'+c)+') Tj ET');y-=size+5;}while(remaining.length);}
 const objects=['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Count '+pages.length+' /Kids ['+pages.map((_,i)=>(4+i*2)+' 0 R').join(' ')+'] >>','<< /Type /Font /Subtype /Type1 /BaseFont /Courier >>'];for(const [i,page] of pages.entries()){const stream=page.join('\n')+'\n';objects.push('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R >> >> /Contents '+(5+i*2)+' 0 R >>','<< /Length '+stream.length+' >>\nstream\n'+stream+'endstream');}let pdf='%PDF-1.4\n';const offsets=[0];for(const [i,obj] of objects.entries()){offsets.push(pdf.length);pdf+=(i+1)+' 0 obj\n'+obj+'\nendobj\n';}const xref=pdf.length;pdf+='xref\n0 '+offsets.length+'\n0000000000 65535 f \n'+offsets.slice(1).map(n=>String(n).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size '+offsets.length+' /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF\n';return new Blob([pdf],{type:'application/pdf'});
}
