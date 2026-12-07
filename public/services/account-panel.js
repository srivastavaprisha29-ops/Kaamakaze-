import {interviewQuestions,reviewAnswer,savePractice,careerAnalytics,structuredQuestions,saveStructuredPractice,progressAnalytics} from './career.js';
import {saveOpportunity,matchOpportunities,careerPlan,communicationDraft,saveCommunication,saveLearningPlan,toggleLearning} from './opportunities.js';
import {isKaiRequest,isKaiResponse} from './contracts.js';
import {parseResumeDocument,renderResumeDocument,serializeResumeDocument,moveSection,updateSection,addSection,sectionHeadings} from './resume-document.js';
import {compareVersions,inspectResume,formatReview} from './resume-review.js';
import {analyzeResume,formatAnalysis,weightedRequirements,formatWeighted} from './ats.js';
import {createAccountClient} from './account.js';
import {parseWorkspaceBackup,exportWorkspace,storageKey} from './storage.js';
import {saveEvidence,searchEvidence,rankEvidence,duplicateEvidence,snapshotEvidence,evidenceNotes} from './evidence.js';
import {profileLimits,evidenceCategories} from './contracts.js';
import {upsertJob} from './applications.js';
import {localDraft,newResume} from './resume.js';
import {hasBackground} from './profile.js';
import {fields} from './profile.js';
import {createAccountEditor} from './account-editor.js';
const client=createAccountClient();
const editor=createAccountEditor(client,localStorage);
let editing=false;
function closeEditor(){if(!editing)return;editor.close();editing=false;clearFeed();clearInterview();$('account-interview-history').replaceChildren();$('account-career-analytics').textContent='';$('account-progress-analytics').textContent='';$('career-metrics').replaceChildren();clearCareerOutputs();$('account-opportunity-form').reset();$('account-opportunity-select').replaceChildren();$('account-opportunity-search').value='';$('account-opportunity-match').textContent='';$('account-kai-feedback').value='';closeSections();clearDocumentPreview();$('account-resume-analysis').textContent='';$('account-autosync').checked=false;$('account-autosync-status').textContent='';clearComparison();$('account-editor').hidden=true;$('account-json').value='';$('account-profile-form').reset();$('account-job-form').reset();$('account-job-select').replaceChildren();$('account-job-form').elements.resumeId.replaceChildren();$('account-job-search').value='';$('account-resume-form').reset();$('account-resume-select').replaceChildren();$('account-resume-body').value='';$('account-evidence-form').reset();$('account-evidence-select').replaceChildren();$('account-evidence-search').value='';for(const id of ['account-pull','account-edit'])$(id).disabled=false;}

const $=id=>document.getElementById(id);
let snapshot=null,identity=null,busy=false;
function clear(){snapshot=null;$('account-upload').disabled=true;$('account-download').disabled=true;}
function message(text){$('account-message').textContent=text;}
async function refresh(){const state=await client.status();if(identity!==state.accountId){closeEditor();clear();client.reset();}identity=state.accountId;$('account-form').hidden=state.authenticated;$('account-controls').hidden=!state.authenticated;return state;}
async function run(work){if(busy)return;busy=true;try{await work();}catch{clear();message('Account operation failed. Saved drafts remain; reopen editor to retry.');}finally{busy=false;}}
$('account-form').addEventListener('submit',event=>{event.preventDefault();const form=event.currentTarget;const username=form.elements.username.value,password=form.elements.password.value,register=event.submitter?.value==='register';form.elements.password.value='';run(async()=>{clear();if(register){await client.register(username,password);message('Registered. Log in to continue.');}else{await client.login(username,password);await refresh();message('Logged in. Guest workspace unchanged.');}});});
$('account-pull').onclick=()=>run(async()=>{await refresh();const result=await client.pull();if(result.accountId!==identity){client.reset();throw new Error('Account changed');}snapshot=result;$('account-upload').disabled=false;$('account-download').disabled=!result.workspace;message('Remote revision '+result.revision+' loaded.');});
$('account-upload').onclick=()=>run(async()=>{if(!snapshot)return;const state=await refresh();if(!snapshot||state.accountId!==snapshot.accountId)return;const raw=localStorage.getItem(storageKey);if(!raw){message('No saved guest workspace.');return;}const workspace=parseWorkspaceBackup(raw);if(!confirm('Replace the account workspace with a copy of the guest workspace? Existing remote data may be overwritten.'))return;const result=await client.push(workspace);clear();message(result.conflict?'Conflict: load the remote snapshot again.':'Guest workspace copied. Load remote snapshot to verify.');});
$('account-download').onclick=()=>run(async()=>{await refresh();if(!snapshot?.workspace)return;const url=URL.createObjectURL(new Blob([exportWorkspace(snapshot.workspace)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='kaamakaze-account-backup.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);});
$('account-logout').onclick=()=>run(async()=>{if(editing&&!confirm('Log out? Unsaved form edits will be discarded; saved drafts remain.'))return;closeEditor();clear();await client.logout();await refresh();message('Logged out. Guest workspace unchanged.');});
window.addEventListener('focus',()=>run(refresh));
refresh().then(()=>{$('account-panel').hidden=false;$('account-nav-link').hidden=false;}).catch(()=>{});

$('account-edit').onclick=()=>run(async()=>{await refresh();clear();const result=await editor.open(identity);editing=true;$('account-editor').hidden=false;$('account-pull').disabled=true;$('account-edit').disabled=true;showWorkspace(result.draft.workspace);$('account-editor-status').textContent=result.conflict?'Remote conflict: draft preserved. Synchronization blocked.':'Account draft loaded.';$('account-sync-draft').disabled=result.conflict;});
$('account-save-draft').onclick=()=>run(async()=>{await refresh();if(!editing)return;showWorkspace(editor.edit(JSON.parse($('account-json').value)).workspace);$('account-editor-status').textContent='Draft saved locally.';});
$('account-sync-draft').onclick=()=>run(async()=>{await refresh();if(!editing)return;if(!confirm('Synchronize saved workspace? Unsaved form edits are not included.'))return;const result=await editor.sync();$('account-editor-status').textContent=result.conflict?'Conflict: draft preserved.':'Draft synchronized.';if(result.conflict)$('account-sync-draft').disabled=true;});
$('account-close-editor').onclick=()=>run(async()=>{if(confirm('Close editor? Unsaved text changes will be discarded; saved drafts remain.'))closeEditor();});

for(const [key,[label]] of Object.entries(fields)){
 const wrapper=document.createElement('label');wrapper.textContent=label;
 const control=document.createElement(key==='name'||key==='contact'?'input':'textarea');control.name=key;control.maxLength=profileLimits[key];wrapper.append(control);$('account-profile-fields').append(wrapper);
}
function showWorkspace(workspace){
 renderAccountResumes(workspace);renderAccountEvidence(workspace);renderAccountJobs(workspace);renderOpportunities(workspace);renderCareer(workspace);
 $('account-json').value=JSON.stringify(workspace,null,2);
 for(const key of Object.keys(fields))$('account-profile-form').elements.namedItem(key).value=workspace.profile[key]||'';
}
$('account-profile-form').onsubmit=event=>{event.preventDefault();run(async()=>{
 await refresh();if(!editing)return;
 const workspace=JSON.parse($('account-json').value);
 const profile={...workspace.profile};
 for(const key of Object.keys(fields))profile[key]=$('account-profile-form').elements.namedItem(key).value.trim();
 const saved=editor.edit({...workspace,profile});showWorkspace(saved.workspace);$('account-editor-status').textContent='Profile draft saved locally. Synchronize to upload.';
});};

function renderAccountResumes(workspace){
 closeSections();
 clearDocumentPreview();
 $('account-resume-analysis').textContent='';
 const select=$('account-resume-select'),previous=select.value;select.replaceChildren();
 for(const resume of workspace.resumes){const option=document.createElement('option');option.value=resume.id;option.textContent=resume.role+' · '+(resume.company||'Independent')+' · '+new Date(resume.created).toLocaleString();select.append(option);}
 if(workspace.resumes.some(r=>r.id===previous))select.value=previous;
 $('account-resume-body').value=workspace.resumes.find(r=>r.id===select.value)?.body||'';
 $('account-resume-version').disabled=$('account-resume-download').disabled=!select.value;
}
function accountWorkspace(){return JSON.parse($('account-json').value);}
$('account-resume-select').onchange=()=>{if(editing)$('account-resume-body').value=accountWorkspace().resumes.find(r=>r.id===$('account-resume-select').value)?.body||'';};
$('account-resume-form').onsubmit=event=>{event.preventDefault();run(async()=>{
 await refresh();if(!editing)return;const workspace=accountWorkspace();if(!hasBackground(workspace.profile))throw new Error('Save professional background first');
 const target=Object.fromEntries([...new FormData(event.target)].map(([k,v])=>[k,v.trim()]));
 if(!target.role||!target.description)throw new Error('Role and description required');
 const evidenceSnapshot=target.useEvidence?snapshotEvidence(workspace.evidence||[],rankEvidence(workspace.evidence||[],target.role+' '+target.description).slice(0,10).map(r=>r.item.id)):[];
 delete target.useEvidence;
 const profile={...workspace.profile};if(evidenceSnapshot.length)profile.notes=[profile.notes,evidenceNotes(evidenceSnapshot)].filter(Boolean).join('\n\n');
 const ai=event.submitter?.value==='kai';const result=ai?await accountKai({...target,profile}):localDraft(profile,target);if(!result)return;if(!result.body||result.body.length>30000)throw new Error('Invalid resume length');
 const resume={...newResume(result,target),evidenceSnapshot,generationBackground:Object.values(profile).join('\n').slice(0,100000)};showWorkspace(editor.edit({...workspace,resumes:[resume,...workspace.resumes]}).workspace);
 $('account-resume-select').value=resume.id;$('account-resume-select').onchange();$('account-editor-status').textContent=ai?'Kai resume saved to account draft.':'Local resume saved to account draft.';
});};
$('account-resume-version').onclick=()=>run(async()=>{await refresh();if(!editing)return;const workspace=accountWorkspace(),old=workspace.resumes.find(r=>r.id===$('account-resume-select').value),body=$('account-resume-body').value.trim();if(!old||!body||body.length>30000)return;const resume={...old,id:crypto.randomUUID(),created:Date.now(),revision:true,previousId:old.id,body};showWorkspace(editor.edit({...workspace,resumes:[resume,...workspace.resumes]}).workspace);$('account-resume-select').value=resume.id;$('account-resume-select').onchange();$('account-editor-status').textContent='New version saved locally.';});
$('account-resume-download').onclick=()=>run(async()=>{await refresh();if(!editing)return;const resume=accountWorkspace().resumes.find(r=>r.id===$('account-resume-select').value);if(!resume)return;const url=URL.createObjectURL(new Blob([resume.body],{type:'text/plain'}));const a=document.createElement('a');a.href=url;a.download='resume.txt';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);});

for(const category of evidenceCategories){for(const select of [$('account-evidence-form').elements.category,$('account-evidence-filter')]){const option=document.createElement('option');option.value=option.textContent=category;select.append(option);}}
function renderAccountEvidence(workspace){
 const select=$('account-evidence-select'),previous=select.value;select.replaceChildren();const fresh=document.createElement('option');fresh.value='';fresh.textContent='New evidence';select.append(fresh);
 for(const item of searchEvidence(workspace.evidence||[],$('account-evidence-search').value,$('account-evidence-filter').value)){const option=document.createElement('option');option.value=item.id;option.textContent=item.title;select.append(option);}
 if([...select.options].some(o=>o.value===previous))select.value=previous;
 fillAccountEvidence(workspace);
}
function fillAccountEvidence(workspace){const form=$('account-evidence-form');form.reset();const item=(workspace.evidence||[]).find(r=>r.id===$('account-evidence-select').value);if(item)for(const key of ['category','title','claim','source','technologies','metric'])form.elements[key].value=item[key]||'';$('account-evidence-delete').disabled=!item;}
$('account-evidence-select').onchange=()=>{if(editing)fillAccountEvidence(accountWorkspace());};
$('account-evidence-search').oninput=$('account-evidence-filter').onchange=()=>{if(editing)renderAccountEvidence(accountWorkspace());};
$('account-evidence-form').onsubmit=event=>{event.preventDefault();run(async()=>{await refresh();if(!editing)return;const workspace=accountWorkspace(),records=workspace.evidence||[],id=$('account-evidence-select').value||undefined,input={...records.find(r=>r.id===id),...Object.fromEntries(new FormData(event.target))};if(duplicateEvidence(records,input.title,input.claim,id).length&&!confirm('Possible duplicate evidence. Save anyway?'))return;showWorkspace(editor.edit({...workspace,evidence:saveEvidence(records,input,id)}).workspace);$('account-editor-status').textContent='Evidence draft saved.';});};
$('account-evidence-delete').onclick=()=>run(async()=>{await refresh();if(!editing)return;const workspace=accountWorkspace(),id=$('account-evidence-select').value;if(id&&confirm('Delete selected evidence? Saved resume snapshots remain.'))showWorkspace(editor.edit({...workspace,evidence:(workspace.evidence||[]).filter(r=>r.id!==id)}).workspace);});

const jobStatuses=['Planning','Applied','Interviewing','Offer received','Offer accepted','Closed without offer'];
function jobOption(select,value,label){const option=document.createElement('option');option.value=value;option.textContent=label;select.append(option);}
for(const status of jobStatuses){jobOption($('account-job-filter'),status,status);jobOption($('account-job-form').elements.status,status,status);}
function renderAccountJobs(workspace){
 const select=$('account-job-select'),previous=select.value,query=$('account-job-search').value.trim().toLowerCase(),status=$('account-job-filter').value;
 select.replaceChildren();jobOption(select,'','New application');
 for(const job of workspace.jobs.filter(j=>(!status||j.status===status)&&(j.role+' '+j.company).toLowerCase().includes(query)))jobOption(select,job.id,job.role+' · '+job.company+' · '+job.status);
 if([...select.options].some(o=>o.value===previous))select.value=previous;
 const resumes=$('account-job-form').elements.resumeId;resumes.replaceChildren();jobOption(resumes,'','No resume linked');for(const resume of workspace.resumes)jobOption(resumes,resume.id,resume.role+' · '+(resume.company||'Independent')+' · '+new Date(resume.created).toLocaleString());
 fillAccountJob(workspace);
}
function fillAccountJob(workspace){const form=$('account-job-form');form.reset();const job=workspace.jobs.find(j=>j.id===$('account-job-select').value);if(job)for(const key of ['role','company','status','applied','outcome','resumeId','timeline','feedback'])form.elements[key].value=job[key]||'';$('account-job-delete').disabled=!job;}
$('account-job-select').onchange=()=>{if(editing)fillAccountJob(accountWorkspace());};
$('account-job-search').oninput=$('account-job-filter').onchange=()=>{if(editing)renderAccountJobs(accountWorkspace());};
$('account-job-form').onsubmit=event=>{event.preventDefault();run(async()=>{await refresh();if(!editing)return;const workspace=accountWorkspace(),id=$('account-job-select').value,old=workspace.jobs.find(j=>j.id===id),input=Object.fromEntries([...new FormData(event.target)].map(([k,v])=>[k,v.trim()]));if(!input.role||!input.company||!jobStatuses.includes(input.status)||input.resumeId&&!workspace.resumes.some(r=>r.id===input.resumeId))throw new Error('Invalid application');const job={...old,...input,id:old?.id||crypto.randomUUID()};showWorkspace(editor.edit({...workspace,jobs:upsertJob(workspace.jobs,job)}).workspace);$('account-editor-status').textContent='Application draft saved.';});};
$('account-job-delete').onclick=()=>run(async()=>{await refresh();if(!editing)return;const workspace=accountWorkspace(),id=$('account-job-select').value;if(id&&confirm('Delete selected application?'))showWorkspace(editor.edit({...workspace,jobs:workspace.jobs.filter(j=>j.id!==id)}).workspace);});

$('account-reopen').onclick=()=>run(async()=>{await refresh();if(!editing)return;if(!confirm('Reload remote revision? Saved local draft is retained; unsaved form edits will be discarded.'))return;closeEditor();const result=await editor.open(identity);editing=true;$('account-editor').hidden=false;$('account-pull').disabled=true;$('account-edit').disabled=true;showWorkspace(result.draft.workspace);$('account-sync-draft').disabled=result.conflict;$('account-editor-status').textContent=result.conflict?'Conflict: saved local draft retained. Export it before resolving externally.':'Draft reopened.';});
$('account-export-draft').onclick=()=>run(async()=>{await refresh();if(!editing)return;const raw=localStorage.getItem('kaamakaze-draft-v1:'+identity);if(!raw)return;const url=URL.createObjectURL(new Blob([exportWorkspace(JSON.parse(raw).workspace)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='account-draft.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);});
window.addEventListener('beforeunload',event=>{if(editing){event.preventDefault();event.returnValue='';}});

function clearComparison(){$('account-conflict').hidden=true;$('account-conflict-local').value='';$('account-conflict-remote').value='';}
$('account-compare').onclick=()=>run(async()=>{await refresh();if(!editing)return;clearComparison();$('account-autosync').checked=false;autosyncStopped=true;const result=await editor.compare();$('account-sync-draft').disabled=true;$('account-conflict-local').value=JSON.stringify(result.local.workspace,null,2);$('account-conflict-remote').value=JSON.stringify(result.remote.workspace,null,2);$('account-conflict').hidden=false;$('account-editor-status').textContent='Compare saved local and remote workspaces before choosing.';});
for(const choice of ['local','remote'])$('account-keep-'+choice).onclick=()=>run(async()=>{await refresh();if(!editing||$('account-conflict').hidden)return;if(!confirm(choice==='local'?'Keep saved local draft? A later sync replaces the compared remote revision.':'Replace saved local draft with remote? Local changes will be lost.'))return;const result=await editor.resolve(choice);clearComparison();showWorkspace(result.workspace);$('account-sync-draft').disabled=false;$('account-editor-status').textContent=choice==='local'?'Local draft retained. Synchronize explicitly to upload.':'Remote workspace restored.';});

let autosyncStopped=false;
$('account-autosync').onchange=()=>{autosyncStopped=false;$('account-autosync-status').textContent=$('account-autosync').checked?'Automatic sync enabled for saved drafts.':'Automatic sync disabled.';};
async function automaticSync(){
 if(!editing||busy||autosyncStopped||!$('account-autosync').checked||$('account-sync-draft').disabled||!navigator.onLine)return;
 busy=true;
 try{await refresh();if(!editing||!editor.pending())return;const result=await editor.sync();if(result.conflict){autosyncStopped=true;$('account-sync-draft').disabled=true;$('account-autosync-status').textContent='Conflict detected. Compare workspaces before continuing.';}else $('account-autosync-status').textContent='Saved draft synchronized.';}
 catch{autosyncStopped=true;$('account-autosync-status').textContent='Synchronization paused. Reopen editor to check remote revision, then enable automatic sync again.';}
 finally{busy=false;}
}
setInterval(automaticSync,5000);
window.addEventListener('online',automaticSync);
window.addEventListener('storage',event=>{if(editing&&event.key==='kaamakaze-draft-v1:'+identity){autosyncStopped=true;$('account-sync-draft').disabled=true;$('account-autosync-status').textContent='Draft changed in another tab. Reopen editor before saving or synchronizing.';message('Another tab changed the saved draft. Your form text remains visible; copy unsaved changes before reopening.');}});

$('account-resume-analyze').onclick=()=>run(async()=>{await refresh();if(!editing)return;const workspace=accountWorkspace(),resume=workspace.resumes.find(r=>r.id===$('account-resume-select').value);if(!resume)return;const background=resume.generationBackground||Object.values(workspace.profile).join('\n');$('account-resume-analysis').textContent=formatAnalysis(analyzeResume($('account-resume-body').value,resume.description,background));});
$('account-resume-body').addEventListener('input',()=>{$('account-resume-analysis').textContent='';});
$('account-resume-select').addEventListener('change',()=>{$('account-resume-analysis').textContent='';});

$('account-resume-review').onclick=()=>run(async()=>{await refresh();if(!editing)return;const workspace=accountWorkspace(),resume=workspace.resumes.find(r=>r.id===$('account-resume-select').value);if(!resume)return;$('account-resume-analysis').textContent=formatReview(inspectResume($('account-resume-body').value,resume.evidenceSnapshot||[],resume.generationBackground||Object.values(workspace.profile).join('\n')));});
$('account-resume-compare').onclick=()=>run(async()=>{await refresh();if(!editing)return;const workspace=accountWorkspace(),resume=workspace.resumes.find(r=>r.id===$('account-resume-select').value),previous=workspace.resumes.find(r=>r.id===resume?.previousId);if(!previous){$('account-resume-analysis').textContent='No linked previous version available.';return;}const result=compareVersions(previous.body,$('account-resume-body').value,resume.description);$('account-resume-analysis').textContent=['Lexical coverage: '+(result.before??'N/A')+' → '+(result.after??'N/A'),'Added lines:',...result.added.map(l=>'+ '+l),'Removed lines:',...result.removed.map(l=>'- '+l)].join('\n');});

function clearDocumentPreview(){const root=$('resume-print-root');root.hidden=true;root.replaceChildren();}
function previewDocument(){if(!editing||!$('account-resume-select').value)return false;const body=$('account-resume-body').value;if(!body.trim())return false;const root=$('resume-print-root');renderResumeDocument(root,parseResumeDocument(body),$('account-resume-template').value);root.hidden=false;return true;}
$('account-resume-preview').onclick=()=>run(async()=>{await refresh();if(previewDocument())$('resume-print-root').scrollIntoView({block:'start'});});
$('account-resume-print').onclick=()=>run(async()=>{await refresh();if(previewDocument())window.print();});
$('account-resume-body').addEventListener('input',clearDocumentPreview);
$('account-resume-select').addEventListener('change',clearDocumentPreview);
$('account-resume-template').addEventListener('change',clearDocumentPreview);

let sectionDoc=null,sectionSource=null;
for(const heading of sectionHeadings){const option=document.createElement('option');option.value=heading;option.textContent=heading; $('account-section-type').append(option);}
function closeSections(){sectionDoc=null;sectionSource=null;$('account-section-editor').hidden=true;$('account-section-intro').value='';$('account-section-list').replaceChildren();}
function renderSections(){const root=$('account-section-list');root.replaceChildren();$('account-section-intro').value=sectionDoc.intro.join('\n');$('account-section-intro').oninput=()=>{sectionDoc.intro=$('account-section-intro').value.split(/\r?\n/).map(l=>l.trim()).filter(Boolean);};
 sectionDoc.sections.forEach((section,index)=>{const group=document.createElement('fieldset'),legend=document.createElement('legend');legend.textContent=section.heading;group.append(legend);const body=document.createElement('textarea');body.rows=4;body.maxLength=30000;body.value=section.lines.join('\n');body.setAttribute('aria-label',section.heading+' content');body.oninput=()=>{sectionDoc=updateSection(sectionDoc,index,section.heading,body.value);};group.append(body);
 for(const [label,delta] of [['Move up',-1],['Move down',1]]){const button=document.createElement('button');button.type='button';button.textContent=label;button.disabled=index+delta<0||index+delta>=sectionDoc.sections.length;button.onclick=()=>{sectionDoc=moveSection(sectionDoc,index,delta);renderSections();};group.append(button);}
 const remove=document.createElement('button');remove.type='button';remove.textContent='Remove section';remove.onclick=()=>{if(confirm('Remove this section from the working document?')){sectionDoc.sections.splice(index,1);renderSections();}};group.append(remove);root.append(group);});
}
$('account-resume-structure').onclick=()=>run(async()=>{await refresh();if(!editing||!$('account-resume-select').value)return;if(sectionDoc&&!confirm('Discard unapplied section edits?'))return;sectionSource=$('account-resume-body').value;sectionDoc=parseResumeDocument(sectionSource);renderSections();$('account-section-editor').hidden=false;});
$('account-section-add').onclick=()=>{if(sectionDoc&&sectionDoc.sections.length<100){sectionDoc=addSection(sectionDoc,$('account-section-type').value.toUpperCase());renderSections();}};
$('account-section-apply').onclick=()=>run(async()=>{await refresh();if(!editing||!sectionDoc)return;if($('account-resume-body').value!==sectionSource)throw new Error('Resume text changed');const body=serializeResumeDocument(sectionDoc);if(!body||body.length>30000)throw new Error('Invalid resume length');$('account-resume-body').value=body;$('account-resume-body').dispatchEvent(new Event('input'));closeSections();$('account-editor-status').textContent='Sections applied to text. Save a new version to persist.';});
$('account-section-cancel').onclick=()=>{if(confirm('Discard unapplied section edits?'))closeSections();};
$('account-resume-select').addEventListener('change',closeSections);

async function accountKai(payload){
 if(!isKaiRequest(payload)){$('account-editor-status').textContent='Invalid Kai input or profile length.';return null;}
 if(!confirm('Send this profile, selected evidence claims and job description (and revision text if applicable) to the configured AI provider?'))return null;
 const expected=identity;$('account-editor-status').textContent='Kai is generating…';
 try{const response=await fetch('/api/account/resume',{method:'POST',headers:{'Content-Type':'application/json','X-Workspace-Account':expected},body:JSON.stringify(payload),signal:AbortSignal.timeout(60000)});const value=await response.json();await refresh();if(!editing||identity!==expected)return null;if(!response.ok||!isKaiResponse(value)){$('account-editor-status').textContent='Kai unavailable or request rejected. Local resume generation remains available.';return null;}return {...value,mode:'Kai AI'};}catch{$('account-editor-status').textContent='Kai request failed. No resume saved.';return null;}
}
$('account-kai-revise').onclick=()=>run(async()=>{await refresh();if(!editing)return;const workspace=accountWorkspace(),old=workspace.resumes.find(r=>r.id===$('account-resume-select').value),feedback=$('account-kai-feedback').value.trim();if(!old||!feedback)return;const profile={...workspace.profile};if(old.evidenceSnapshot?.length)profile.notes=[profile.notes,evidenceNotes(old.evidenceSnapshot)].filter(Boolean).join('\n\n');const target={role:old.role,company:old.company,description:old.description};const result=await accountKai({...target,profile,previous:$('account-resume-body').value,feedback});if(!result)return;const resume={...newResume(result,target,true),previousId:old.id,evidenceSnapshot:old.evidenceSnapshot||[],generationBackground:Object.values(profile).join('\n').slice(0,100000)};showWorkspace(editor.edit({...workspace,resumes:[resume,...workspace.resumes]}).workspace);$('account-resume-select').value=resume.id;$('account-resume-select').onchange();$('account-kai-feedback').value='';$('account-editor-status').textContent='Kai revision saved as a new version.';});

function renderOpportunities(workspace){const select=$('account-opportunity-select'),old=select.value;select.replaceChildren(new Option('New opportunity',''));for(const {item,analysis} of matchOpportunities(workspace.opportunities||[],workspace.profile,workspace.evidence||[],$('account-opportunity-search').value,$('account-match-mode').value))select.append(new Option(item.role+' · '+item.company+' · '+(analysis.coverage??'N/A')+'% '+$('account-match-mode').value+' coverage',item.id));if([...select.options].some(o=>o.value===old))select.value=old;fillOpportunity(workspace);}
function fillOpportunity(workspace){clearCareerOutputs();const item=(workspace.opportunities||[]).find(o=>o.id===$('account-opportunity-select').value),form=$('account-opportunity-form');form.reset();if(item)for(const k of ['role','company','location','url','deadline','description'])form.elements[k].value=item[k];const result=item&&matchOpportunities([item],workspace.profile,workspace.evidence||[],'',$('account-match-mode').value)[0].analysis;$('account-opportunity-match').textContent=result?'Background coverage ('+$('account-match-mode').value+'): '+(result.coverage??'N/A')+'%\nMatched: '+result.matched.join(', ')+'\nMissing: '+result.missing.join(', ')+'\nNot a hiring probability.':'';renderSavedCareer(workspace);}
$('account-opportunity-select').onchange=()=>{if(editing)fillOpportunity(accountWorkspace());};$('account-opportunity-search').oninput=()=>{if(editing)renderOpportunities(accountWorkspace());};
$('account-opportunity-form').onsubmit=e=>{e.preventDefault();run(async()=>{await refresh();if(!editing)return;const w=accountWorkspace(),input=Object.fromEntries([...new FormData(e.target)].map(([k,v])=>[k,v.trim()]));const opportunities=saveOpportunity(w.opportunities||[],input,$('account-opportunity-select').value||undefined);showWorkspace(editor.edit({...w,opportunities}).workspace);$('account-opportunity-select').value=opportunities[0].id;fillOpportunity(accountWorkspace());$('account-editor-status').textContent='Opportunity saved.';});};
$('account-opportunity-delete').onclick=()=>run(async()=>{await refresh();if(!editing||!$('account-opportunity-select').value||!confirm('Remove saved opportunity?'))return;const w=accountWorkspace();showWorkspace(editor.edit({...w,opportunities:(w.opportunities||[]).filter(o=>o.id!==$('account-opportunity-select').value)}).workspace);});
$('account-opportunity-target').onclick=()=>run(async()=>{await refresh();if(!editing)return;const item=(accountWorkspace().opportunities||[]).find(o=>o.id===$('account-opportunity-select').value);if(item)for(const k of ['role','company','description'])$('account-resume-form').elements[k].value=item[k];});
$('account-opportunity-track').onclick=()=>run(async()=>{await refresh();if(!editing)return;const w=accountWorkspace(),item=(w.opportunities||[]).find(o=>o.id===$('account-opportunity-select').value);if(!item||w.jobs.some(j=>j.role===item.role&&j.company===item.company))return;showWorkspace(editor.edit({...w,jobs:upsertJob(w.jobs,{id:crypto.randomUUID(),role:item.role,company:item.company,status:'Planning',timeline:item.url})}).workspace);$('account-editor-status').textContent='Application added to planning.';});

$('account-resume-weighted').onclick=()=>run(async()=>{await refresh();if(!editing)return;const workspace=accountWorkspace(),resume=workspace.resumes.find(r=>r.id===$('account-resume-select').value);if(!resume)return;$('account-resume-analysis').textContent=formatWeighted(weightedRequirements($('account-resume-body').value,resume.description,resume.generationBackground||Object.values(workspace.profile).join('\n')));});

function clearCareerOutputs(){clearInterview();$('account-learning-list').replaceChildren();$('account-communication-history').replaceChildren();$('account-gap-output').textContent='';$('account-communication-text').value='';}
function selectedOpportunity(w){return (w.opportunities||[]).find(o=>o.id===$('account-opportunity-select').value);}
$('account-gap-plan').onclick=()=>run(async()=>{await refresh();if(!editing)return;const w=accountWorkspace(),item=selectedOpportunity(w);if(!item)return;$('account-gap-output').textContent=careerPlan(item,w.profile,w.evidence||[]).map(x=>x.action).join('\n\n')||'No missing lexical terms detected. Review actual requirements manually.';});
$('account-communication-generate').onclick=()=>run(async()=>{await refresh();if(!editing)return;const w=accountWorkspace(),item=selectedOpportunity(w);if(!item)return;if($('account-communication-text').value&&!confirm('Replace current communication draft?'))return;$('account-communication-text').value=communicationDraft(item,w.profile,w.evidence||[],$('account-communication-kind').value);});
$('account-communication-download').onclick=()=>run(async()=>{await refresh();if(!editing)return;const body=$('account-communication-text').value;if(!body.trim())return;const url=URL.createObjectURL(new Blob([body],{type:'text/plain'}));const a=document.createElement('a');a.href=url;a.download='kaamakaze-communication.txt';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);});

let interviewOpportunity=null;
let interviewSettings=null,practicePrevious=null;
function clearInterview(){interviewSettings=null;practicePrevious=null;interviewOpportunity=null;$('account-interview-question').replaceChildren();$('account-interview-answer').value='';$('account-interview-feedback').textContent='';}
function renderCareer(w){const progress=progressAnalytics(w);$('account-progress-analytics').textContent='Unique questions: '+progress.uniqueQuestions+'\nAnswer revisions: '+progress.revisions+'\nLearning tasks: '+progress.learningDone+'/'+progress.learningTotal+'\nSaved communications: '+progress.communications;const a=careerAnalytics(w);const metrics=$('career-metrics');metrics.replaceChildren();for(const [label,value] of [['Applications',a.applications],['Opportunities',a.opportunities],['Resume versions',a.resumes],['Evidence records',a.evidence],['Practice answers',a.practice]]){const tile=document.createElement('div');tile.className='career-metric';const number=document.createElement('strong'),caption=document.createElement('span');number.textContent=String(value);caption.textContent=label;tile.append(number,caption);metrics.append(tile);}$('account-career-analytics').textContent=['Applications: '+a.applications,'Saved opportunities: '+a.opportunities,'Resume versions: '+a.resumes,'Evidence records: '+a.evidence,'Practice answers: '+a.practice,...a.statuses.map(([k,v])=>k+': '+v)].join('\n');const select=$('account-interview-history');select.replaceChildren(new Option('Choose saved practice',''));for(const x of w.practice||[])select.append(new Option(x.question.slice(0,100),x.id));}
$('account-interview-start').onclick=()=>run(async()=>{await refresh();if(!editing)return;const item=selectedOpportunity(accountWorkspace());if(!item)return;clearInterview();interviewOpportunity=item.id;for(const q of interviewQuestions(item))$('account-interview-question').append(new Option(q,q));});
$('account-interview-save').onclick=()=>run(async()=>{await refresh();if(!editing||!interviewOpportunity)return;const w=accountWorkspace(),answer=$('account-interview-answer').value,question=$('account-interview-question').value;if(!w.opportunities?.some(o=>o.id===interviewOpportunity))return;const practice=interviewSettings?saveStructuredPractice(w.practice||[],interviewOpportunity,question,answer,interviewSettings.category,interviewSettings.difficulty,practicePrevious):savePractice(w.practice||[],interviewOpportunity,question,answer);const feedback=reviewAnswer(answer);showWorkspace(editor.edit({...w,practice}).workspace);$('account-interview-feedback').textContent='Saved. Words: '+feedback.words+'\n'+feedback.prompts.join('\n');});
$('account-interview-history').onchange=()=>{if(!editing)return;const x=(accountWorkspace().practice||[]).find(x=>x.id===$('account-interview-history').value);$('account-interview-feedback').textContent=x?x.question+'\n\n'+x.answer:'';};
$('account-interview-delete').onclick=()=>run(async()=>{await refresh();if(!editing||!$('account-interview-history').value||!confirm('Delete saved practice?'))return;const w=accountWorkspace();showWorkspace(editor.edit({...w,practice:(w.practice||[]).filter(x=>x.id!==$('account-interview-history').value)}).workspace);});

let feedItems=[];
function clearFeed(){feedItems=[];$('account-feed-source').replaceChildren();$('account-feed-item').replaceChildren();$('account-feed-status').textContent='';}
async function feedRequest(input){const expected=identity;const response=await fetch('/api/account/discovery',{method:'POST',headers:{'Content-Type':'application/json','X-Workspace-Account':expected},body:JSON.stringify(input),signal:AbortSignal.timeout(15000)});const data=await response.json();await refresh();if(!editing||identity!==expected)return null;if(!response.ok)throw new Error('Discovery unavailable');return data;}
$('account-feed-sources').onclick=()=>run(async()=>{await refresh();if(!editing)return;clearFeed();const data=await feedRequest({});if(!data)return;for(const s of data.sources)$('account-feed-source').append(new Option(s.name,s.id));$('account-feed-status').textContent=data.sources.length?'Choose an employer source.':'No employer feeds configured.';});
$('account-feed-load').onclick=()=>run(async()=>{await refresh();if(!editing||!$('account-feed-source').value)return;feedItems=[];$('account-feed-item').replaceChildren();const data=await feedRequest({source:$('account-feed-source').value});if(!data)return;feedItems=data.items;for(const {item,analysis} of matchOpportunities(feedItems,accountWorkspace().profile,accountWorkspace().evidence||[]))$('account-feed-item').append(new Option(item.role+' · '+item.location+' · '+(analysis.coverage??'N/A')+'% lexical coverage',item.id));$('account-feed-status').textContent=feedItems.length+' openings returned. Confirm availability and eligibility on the employer site.';});
$('account-feed-import').onclick=()=>run(async()=>{await refresh();if(!editing)return;const item=feedItems.find(x=>x.id===$('account-feed-item').value);if(!item)return;const form=$('account-opportunity-form');$('account-opportunity-select').value='';fillOpportunity(accountWorkspace());for(const k of ['role','company','location','url','deadline','description'])form.elements[k].value=item[k];$('account-feed-status').textContent='Review imported details, then save opportunity.';});

$('account-match-mode').onchange=()=>{if(editing)renderOpportunities(accountWorkspace());};

function renderSavedCareer(w){const item=selectedOpportunity(w),history=$('account-communication-history'),list=$('account-learning-list');history.replaceChildren(new Option('Choose saved version',''));list.replaceChildren();if(!item)return;for(const c of w.communications||[])if(c.opportunityId===item.id)history.append(new Option(c.kind+' · '+new Date(c.created).toLocaleString(),c.id));for(const t of w.learning||[])if(t.opportunityId===item.id){const label=document.createElement('label'),check=document.createElement('input');check.type='checkbox';check.checked=t.done;check.onchange=()=>run(async()=>{await refresh();if(!editing)return;const current=accountWorkspace();if(selectedOpportunity(current)?.id!==item.id)return;showWorkspace(editor.edit({...current,learning:toggleLearning(current.learning||[],t.id)}).workspace);});label.append(check,document.createTextNode(t.term+' — '+t.action));list.append(label);}}
$('account-learning-save').onclick=()=>run(async()=>{await refresh();if(!editing)return;const w=accountWorkspace(),item=selectedOpportunity(w);if(!item)return;showWorkspace(editor.edit({...w,learning:saveLearningPlan(w.learning||[],item.id,careerPlan(item,w.profile,w.evidence||[]))}).workspace);$('account-editor-status').textContent='Learning plan saved.';});
$('account-communication-save').onclick=()=>run(async()=>{await refresh();if(!editing)return;const w=accountWorkspace(),item=selectedOpportunity(w);if(!item)return;const communications=saveCommunication(w.communications||[],item.id,$('account-communication-kind').value,$('account-communication-text').value);showWorkspace(editor.edit({...w,communications}).workspace);$('account-editor-status').textContent='Communication version saved.';});
$('account-communication-history').onchange=()=>{if(!editing)return;const w=accountWorkspace(),c=(w.communications||[]).find(x=>x.id===$('account-communication-history').value&&x.opportunityId===selectedOpportunity(w)?.id);if(c){$('account-communication-kind').value=c.kind;$('account-communication-text').value=c.body;}};
$('account-communication-delete').onclick=()=>run(async()=>{await refresh();if(!editing||!confirm('Delete selected saved communication?'))return;const w=accountWorkspace(),id=$('account-communication-history').value,item=selectedOpportunity(w);if(!item||!id)return;showWorkspace(editor.edit({...w,communications:(w.communications||[]).filter(c=>c.id!==id||c.opportunityId!==item.id)}).workspace);});

$('account-interview-structured').onclick=()=>run(async()=>{await refresh();if(!editing)return;const item=selectedOpportunity(accountWorkspace());if(!item)return;clearInterview();interviewOpportunity=item.id;interviewSettings={category:$('account-interview-category').value,difficulty:$('account-interview-difficulty').value};for(const q of structuredQuestions(item,interviewSettings.category,interviewSettings.difficulty))$('account-interview-question').append(new Option(q,q));});
$('account-interview-revise').onclick=()=>run(async()=>{await refresh();if(!editing)return;const w=accountWorkspace(),x=(w.practice||[]).find(x=>x.id===$('account-interview-history').value);if(!x||!w.opportunities?.some(o=>o.id===x.opportunityId))return;clearInterview();interviewOpportunity=x.opportunityId;interviewSettings={category:x.category||'behavioral',difficulty:x.difficulty||'foundation'};practicePrevious=x.id;$('account-interview-question').append(new Option(x.question,x.question));$('account-interview-answer').value=x.answer;});
