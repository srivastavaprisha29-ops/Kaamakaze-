import {createAccountDraft} from './account-draft.js';
export function createAccountEditor(client,storage){
 let draft=null,identity=null,blocked=false,busy=false;
 async function exclusive(work){if(busy)throw new Error('Operation in progress');busy=true;try{return await work();}finally{busy=false;}}
 return {
  open:(expectedIdentity)=>exclusive(async()=>{draft=null;identity=null;blocked=true;const remote=await client.pull();if(expectedIdentity&&remote.accountId!==expectedIdentity){client.reset();throw new Error('Account changed');}const next=createAccountDraft(storage,remote.accountId);const result=next.initialize(remote);draft=next;identity=remote.accountId;blocked=result.conflict;return result;}),
  edit(workspace){if(!draft||busy)throw new Error('Editor unavailable');return draft.edit(workspace);},
  sync:()=>exclusive(async()=>{
   if(!draft||blocked)throw new Error('Resolve conflict or reopen editor');
   const state=await client.status();if(state.accountId!==identity){blocked=true;throw new Error('Account changed');}
   const sent=draft.read();if(!sent.dirty)return {ok:true,revision:sent.revision};
   try{const result=await client.push(sent.workspace,sent.revision);if(result.conflict){blocked=true;return result;}return {ok:true,draft:draft.acknowledge(sent,result.revision)};}catch(error){blocked=true;throw error;}
  }),
  close(){if(busy)throw new Error('Operation in progress');draft=null;identity=null;blocked=true;client.reset();}
 };
}
