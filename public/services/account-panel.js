import {createAccountClient} from './account.js';
import {parseWorkspaceBackup,exportWorkspace,storageKey} from './storage.js';
import {fields} from './profile.js';
import {createAccountEditor} from './account-editor.js';
const client=createAccountClient();
const editor=createAccountEditor(client,localStorage);
let editing=false;
function closeEditor(){if(!editing)return;editor.close();editing=false;$('account-editor').hidden=true;$('account-json').value='';$('account-profile-form').reset();for(const id of ['account-pull','account-edit'])$(id).disabled=false;}

const $=id=>document.getElementById(id);
let snapshot=null,identity=null,busy=false;
function clear(){snapshot=null;$('account-upload').disabled=true;$('account-download').disabled=true;}
function message(text){$('account-message').textContent=text;}
async function refresh(){const state=await client.status();if(identity!==state.accountId){closeEditor();clear();client.reset();}identity=state.accountId;$('account-form').hidden=state.authenticated;$('account-controls').hidden=!state.authenticated;return state;}
async function run(work){if(busy)return;busy=true;try{await work();}catch{clear();message('Account operation failed. Reload remote snapshot before retrying.');}finally{busy=false;}}
$('account-form').addEventListener('submit',event=>{event.preventDefault();const form=event.currentTarget;const username=form.elements.username.value,password=form.elements.password.value,register=event.submitter?.value==='register';form.elements.password.value='';run(async()=>{clear();if(register){await client.register(username,password);message('Registered. Log in to continue.');}else{await client.login(username,password);await refresh();message('Logged in. Guest workspace unchanged.');}});});
$('account-pull').onclick=()=>run(async()=>{await refresh();const result=await client.pull();if(result.accountId!==identity){client.reset();throw new Error('Account changed');}snapshot=result;$('account-upload').disabled=false;$('account-download').disabled=!result.workspace;message('Remote revision '+result.revision+' loaded.');});
$('account-upload').onclick=()=>run(async()=>{if(!snapshot)return;const state=await refresh();if(!snapshot||state.accountId!==snapshot.accountId)return;const raw=localStorage.getItem(storageKey);if(!raw){message('No saved guest workspace.');return;}const workspace=parseWorkspaceBackup(raw);if(!confirm('Replace the account workspace with a copy of the guest workspace? Existing remote data may be overwritten.'))return;const result=await client.push(workspace);clear();message(result.conflict?'Conflict: load the remote snapshot again.':'Guest workspace copied. Load remote snapshot to verify.');});
$('account-download').onclick=()=>run(async()=>{await refresh();if(!snapshot?.workspace)return;const url=URL.createObjectURL(new Blob([exportWorkspace(snapshot.workspace)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='kaamakaze-account-backup.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);});
$('account-logout').onclick=()=>run(async()=>{closeEditor();clear();await client.logout();await refresh();message('Logged out. Guest workspace unchanged.');});
window.addEventListener('focus',()=>run(refresh));
refresh().then(()=>$('account-panel').hidden=false).catch(()=>{});

$('account-edit').onclick=()=>run(async()=>{await refresh();clear();const result=await editor.open();editing=true;$('account-editor').hidden=false;$('account-pull').disabled=true;$('account-edit').disabled=true;showWorkspace(result.draft.workspace);$('account-editor-status').textContent=result.conflict?'Remote conflict: draft preserved. Synchronization blocked.':'Account draft loaded.';$('account-sync-draft').disabled=result.conflict;});
$('account-save-draft').onclick=()=>run(async()=>{await refresh();if(!editing)return;showWorkspace(editor.edit(JSON.parse($('account-json').value)).workspace);$('account-editor-status').textContent='Draft saved locally.';});
$('account-sync-draft').onclick=()=>run(async()=>{await refresh();if(!editing)return;editor.edit(JSON.parse($('account-json').value));const result=await editor.sync();$('account-editor-status').textContent=result.conflict?'Conflict: draft preserved.':'Draft synchronized.';if(result.conflict)$('account-sync-draft').disabled=true;});
$('account-close-editor').onclick=()=>run(async()=>{if(confirm('Close editor? Unsaved text changes will be discarded; saved drafts remain.'))closeEditor();});

for(const [key,[label]] of Object.entries(fields)){
 const wrapper=document.createElement('label');wrapper.textContent=label;
 const control=document.createElement(key==='name'||key==='contact'?'input':'textarea');control.name=key;wrapper.append(control);$('account-profile-fields').append(wrapper);
}
function showWorkspace(workspace){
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
