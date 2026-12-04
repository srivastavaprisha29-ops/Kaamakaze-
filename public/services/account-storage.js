import {isWorkspace} from './contracts.js';
export function accountStorage(storage,accountId){
 if(typeof accountId!=='string'||! /^[a-f0-9-]{36}$/.test(accountId))throw new Error('Invalid account identity');
 const key='kaamakaze-account-v1:'+accountId;
 return {
  load(){const raw=storage.getItem(key);if(raw===null)return null;const value=JSON.parse(raw);if(!isWorkspace(value))throw new Error('Invalid cached workspace');return value;},
  save(value){if(!isWorkspace(value))throw new Error('Invalid workspace');storage.setItem(key,JSON.stringify(value));},
  clear(){storage.removeItem(key);}
 };
}
