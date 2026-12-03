import {randomBytes,createHash} from 'node:crypto';
const digest=token=>createHash('sha256').update(token).digest('hex');
export function createSessionStore({now=Date.now,ttl=8*60*60*1000,maxSessions=10000}={}) {
 if(!Number.isSafeInteger(ttl)||ttl<=0||!Number.isSafeInteger(maxSessions)||maxSessions<=0) throw new Error('Invalid session configuration');
 const sessions=new Map();
 function prune(){for(const [key,value] of sessions) if(value.expires<=now()) sessions.delete(key);}
 return {
  issue(userId){
   if(typeof userId!=='string'||!userId.trim()) throw new Error('Invalid user ID');
   prune();
   if(sessions.size>=maxSessions) throw new Error('Session capacity reached');
   const token=randomBytes(32).toString('base64url');
   sessions.set(digest(token),{userId,expires:now()+ttl});
   return token;
  },
  resolve(token){
   if(typeof token!=='string'||! /^[A-Za-z0-9_-]{43}$/.test(token)) return null;
   const key=digest(token),entry=sessions.get(key);
   if(!entry) return null;
   if(entry.expires<=now()){sessions.delete(key);return null;}
   return {...entry};
  },
  revoke(token){if(typeof token==='string') sessions.delete(digest(token));},
  revokeUser(userId){for(const [key,value] of sessions) if(value.userId===userId) sessions.delete(key);}
 };
}
export function sessionCookie(token,{secure=true,maxAge=28800}={}){
 if(typeof token!=='string'||! /^[A-Za-z0-9_-]{43}$/.test(token)||!Number.isSafeInteger(maxAge)||maxAge<0) throw new Error('Invalid cookie');
 return 'kaamakaze_session='+token+'; Path=/; HttpOnly; SameSite=Strict; Max-Age='+maxAge+(secure?'; Secure':'');
}
