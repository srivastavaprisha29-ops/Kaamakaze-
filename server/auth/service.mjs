import {randomUUID,randomBytes} from 'node:crypto';
import {hashPassword,verifyPassword} from './password.mjs';
import {createAttemptLimiter} from './attempts.mjs';
import {createSessionStore} from './session.mjs';
export async function createAuthService(db,{sessions=createSessionStore(),limiter=createAttemptLimiter(),networkLimiter=createAttemptLimiter({limit:30}),maxConcurrent=2}={}){
 const dummy=await hashPassword(randomBytes(32).toString('hex'));
 let active=0;
 const normalize=value=>typeof value==='string'&&/^[a-zA-Z0-9_.-]{3,64}$/.test(value)?value.toLowerCase():null;
 async function bounded(work){if(active>=maxConcurrent)return null;active++;try{return await work();}finally{active--;}}
 function allowed(name,network){return typeof network==='string'&&network.length>0&&networkLimiter.take(network)&&limiter.take(name);}
 return {
  async register(username,password,network){
   const name=normalize(username);if(!name||!allowed(name,network))return null;
   return bounded(async()=>{const hash=await hashPassword(password);if(db.findCredential(name))return null;
    const id=randomUUID();try{db.createCredential(id,name,hash);}catch(error){if(db.findCredential(name))return null;throw error;}return {id};});
  },
  async login(username,password,network){
   const name=normalize(username);if(!name||!allowed(name,network))return null;
   return bounded(async()=>{const record=db.findCredential(name);const valid=await verifyPassword(password,record?.hash||dummy);return valid&&record&&db.findCredential(name)?.id===record.id?sessions.issue(record.id):null;});
  },
  async deleteAccount(id,password,network){if(!allowed('delete:'+id,network))return false;return Boolean(await bounded(async()=>{const record=db.findCredentialById(id);if(!record||!await verifyPassword(password,record.hash))return false;const deleted=db.deleteAccount(id);sessions.revokeUser(id);return deleted;}));},
  authenticate(token){const id=sessions.resolve(token)?.userId;return id&&db.findCredentialById(id)?id:null;},
  logout(token){sessions.revoke(token);},
  revokeAccount(id){sessions.revokeUser(id);}
 };
}
