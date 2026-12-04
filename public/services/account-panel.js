import {createAccountClient} from './account.js';
import {parseWorkspaceBackup,exportWorkspace,storageKey} from './storage.js';
const client=createAccountClient();
const $=id=>document.getElementById(id);
let snapshot=null,identity=null,busy=false;
function clear(){snapshot=null;$('account-upload').disabled=true;$('account-download').disabled=true;}
function message(text){$('account-message').textContent=text;}
async function refresh(){const state=await client.status();if(identity!==state.accountId){clear();client.reset();}identity=state.accountId;$('account-form').hidden=state.authenticated;$('account-controls').hidden=!state.authenticated;return state;}
async function run(work){if(busy)return;busy=true;try{await work();}catch{clear();message('Account operation failed. Reload remote snapshot before retrying.');}finally{busy=false;}}
$('account-form').addEventListener('submit',event=>{event.preventDefault();const form=event.currentTarget;const username=form.elements.username.value,password=form.elements.password.value,register=event.submitter?.value==='register';form.elements.password.value='';run(async()=>{clear();if(register){await client.register(username,password);message('Registered. Log in to continue.');}else{await client.login(username,password);await refresh();message('Logged in. Guest workspace unchanged.');}});});
$('account-pull').onclick=()=>run(async()=>{await refresh();const result=await client.pull();if(result.accountId!==identity){client.reset();throw new Error('Account changed');}snapshot=result;$('account-upload').disabled=false;$('account-download').disabled=!result.workspace;message('Remote revision '+result.revision+' loaded.');});
$('account-upload').onclick=()=>run(async()=>{if(!snapshot)return;const state=await refresh();if(!snapshot||state.accountId!==snapshot.accountId)return;const raw=localStorage.getItem(storageKey);if(!raw){message('No saved guest workspace.');return;}const workspace=parseWorkspaceBackup(raw);if(!confirm('Replace the account workspace with a copy of the guest workspace? Existing remote data may be overwritten.'))return;const result=await client.push(workspace);clear();message(result.conflict?'Conflict: load the remote snapshot again.':'Guest workspace copied. Load remote snapshot to verify.');});
$('account-download').onclick=()=>run(async()=>{await refresh();if(!snapshot?.workspace)return;const url=URL.createObjectURL(new Blob([exportWorkspace(snapshot.workspace)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='kaamakaze-account-backup.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);});
$('account-logout').onclick=()=>run(async()=>{clear();await client.logout();await refresh();message('Logged out. Guest workspace unchanged.');});
window.addEventListener('focus',()=>run(refresh));
refresh().then(()=>$('account-panel').hidden=false).catch(()=>{});
