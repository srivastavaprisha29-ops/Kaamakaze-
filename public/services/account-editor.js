import {createAccountDraft} from './account-draft.js';
export function createAccountEditor(client,storage){
 let draft=null,identity=null,blocked=false,busy=false,comparison=null,observed=null;
 async function exclusive(work){if(busy)throw new Error('Operation in progress');busy=true;try{return await work();}finally{busy=false;}}
 return {
  open:(expectedIdentity)=>exclusive(async()=>{comparison=null;draft=null;identity=null;blocked=true;const remote=await client.pull();if(expectedIdentity&&remote.accountId!==expectedIdentity){client.reset();throw new Error('Account changed');}const next=createAccountDraft(storage,remote.accountId);const result=next.initialize(remote);draft=next;identity=remote.accountId;blocked=result.conflict;observed=JSON.stringify(result.draft);return result;}),
  pending(){return Boolean(draft&&!blocked&&!busy&&draft.read()?.dirty);},
  edit(workspace){if(!draft||busy)throw new Error('Editor unavailable');if(JSON.stringify(draft.read())!==observed)throw new Error('Draft changed in another tab');const result=draft.edit(workspace);observed=JSON.stringify(result);return result;},
  sync:()=>exclusive(async()=>{
   if(!draft||blocked)throw new Error('Resolve conflict or reopen editor');
   const state=await client.status();if(state.accountId!==identity){blocked=true;throw new Error('Account changed');}
   const sent=draft.read();if(JSON.stringify(sent)!==observed){blocked=true;throw new Error('Draft changed in another tab');}if(!sent.dirty)return {ok:true,revision:sent.revision};
   try{const result=await client.push(sent.workspace,sent.revision);if(result.conflict){blocked=true;return result;}const saved=draft.acknowledge(sent,result.revision);observed=JSON.stringify(saved);return {ok:true,draft:saved};}catch(error){blocked=true;throw error;}
  }),
  compare:()=>exclusive(async()=>{if(!draft)throw new Error('Editor unavailable');blocked=true;comparison=null;const remote=await client.pull();if(remote.accountId!==identity){client.reset();throw new Error('Account changed');}const local=draft.read();comparison={remote,local};return structuredClone(comparison);}),
  resolve:choice=>exclusive(async()=>{if(!comparison||!draft)throw new Error('Compare first');const state=await client.status();if(state.accountId!==identity)throw new Error('Account changed');const result=draft.resolve(comparison.remote,choice,comparison.local);comparison=null;blocked=false;observed=JSON.stringify(result);return result;}),
  close(){comparison=null;if(busy)throw new Error('Operation in progress');draft=null;identity=null;blocked=true;client.reset();}
 };
}
