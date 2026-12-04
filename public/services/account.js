import {isWorkspace} from './contracts.js';
export function createAccountClient(fetchImpl=globalThis.fetch){
 let revision=null,epoch=0,busy=false,accountId=null;
 async function request(path,method='GET',payload){
  const response=await fetchImpl(path,{method,credentials:'same-origin',cache:'no-store',...(payload===undefined?{}:{headers:{'Content-Type':'application/json',...(method==='PUT'&&accountId?{'X-Workspace-Account':accountId}:{})},body:JSON.stringify(payload)})});
  if(response.status===409)return {conflict:true};
  if(!response.ok)throw new Error('Account request failed ('+response.status+')');
  return response.json();
 }
 async function exclusive(work){if(busy)throw new Error('Account operation in progress');busy=true;try{return await work();}finally{busy=false;}}
 return {
  status:()=>request('/api/auth/session'),
  register:(username,password)=>exclusive(()=>request('/api/auth/register','POST',{username,password})),
  login:(username,password)=>exclusive(async()=>{revision=null;accountId=null;epoch++;return request('/api/auth/login','POST',{username,password});}),
  logout:()=>exclusive(async()=>{revision=null;accountId=null;epoch++;return request('/api/auth/logout','POST');}),
  pull:()=>exclusive(async()=>{
   revision=null;accountId=null;
   const result=await request('/api/workspace');
   if(typeof result.accountId!=='string'||!result.accountId)throw new Error('Missing account identity');
   if(!Number.isSafeInteger(result.revision)||result.revision<0||(result.revision===0?result.workspace!==null:!isWorkspace(result.workspace)))throw new Error('Invalid remote workspace');
   revision=result.revision;accountId=result.accountId;return result;
  }),
  push:(workspace,baseRevision)=>exclusive(async()=>{
   if(baseRevision!==undefined&&baseRevision!==revision)return {conflict:true};
   if(revision===null)throw new Error('Load remote workspace first');
   if(!isWorkspace(workspace))throw new Error('Invalid workspace');
   const expected=revision,current=epoch;
   const result=await request('/api/workspace','PUT',{revision:expected,workspace});
   if(result.conflict){revision=null;return result;}
   if(result.ok!==true||result.revision!==expected+1||epoch!==current){revision=null;throw new Error('Invalid update acknowledgement');}
   revision=result.revision;return result;
  }),
  reset(){if(busy)throw new Error('Account operation in progress');revision=null;accountId=null;epoch++;}
 };
}
