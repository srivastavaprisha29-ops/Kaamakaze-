import {isWorkspace} from './contracts.js';
export function createAccountDraft(storage,accountId){
 if(typeof accountId!=='string'||! /^[a-f0-9-]{36}$/.test(accountId))throw new Error('Invalid account identity');
 const key='kaamakaze-draft-v1:'+accountId;
 function valid(value){return value&&value.accountId===accountId&&Number.isSafeInteger(value.revision)&&value.revision>=0&&isWorkspace(value.workspace)&&typeof value.dirty==='boolean';}
 function read(){const raw=storage.getItem(key);if(raw===null)return null;const value=JSON.parse(raw);if(!valid(value))throw new Error('Invalid account draft');return value;}
 function write(value){if(!valid(value))throw new Error('Invalid account draft');storage.setItem(key,JSON.stringify(value));return value;}
 return {
  read,
  initialize(remote){if(remote.accountId!==accountId)throw new Error('Account changed');const existing=read();if(existing?.dirty)return {conflict:existing.revision!==remote.revision,draft:existing};return {conflict:false,draft:write({accountId,revision:remote.revision,workspace:remote.workspace??{profile:{},resumes:[],jobs:[]},dirty:false})};},
  edit(workspace){const current=read();if(!current)throw new Error('Load account draft first');return write({...current,workspace,dirty:true});},
  acknowledge(sent,revision){const current=read();if(!valid(sent)||!current||current.revision!==sent.revision||revision!==sent.revision+1)throw new Error('Invalid acknowledgement');return write({...current,revision,dirty:JSON.stringify(current.workspace)!==JSON.stringify(sent.workspace)});},
  resolve(remote,choice,expected){if(remote.accountId!==accountId||!['local','remote'].includes(choice))throw new Error('Invalid resolution');const current=read();if(!current||JSON.stringify(current)!==JSON.stringify(expected))throw new Error('Draft changed during comparison');return write({accountId,revision:remote.revision,workspace:choice==='local'?current.workspace:remote.workspace??{profile:{},resumes:[],jobs:[]},dirty:choice==='local'});},
  discard(){storage.removeItem(key);}
 };
}
