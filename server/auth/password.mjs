import {randomBytes,scrypt,timingSafeEqual} from 'node:crypto';
import {promisify} from 'node:util';
const derive=promisify(scrypt);
const options={N:32768,r:8,p:3,maxmem:64*1024*1024};
function valid(password){return typeof password==='string'&&Buffer.byteLength(password)>=12&&Buffer.byteLength(password)<=1024;}
export async function hashPassword(password){
 if(!valid(password))throw new Error('Password must contain 12–1024 UTF-8 bytes');
 const salt=randomBytes(16);
 const hash=await derive(password,salt,64,options);
 return 'scrypt-v1:'+salt.toString('hex')+':'+hash.toString('hex');
}
export async function verifyPassword(password,encoded){
 if(!valid(password)||typeof encoded!=='string'||!/^scrypt-v1:[a-f0-9]{32}:[a-f0-9]{128}$/.test(encoded))return false;
 const [,salt,hash]=encoded.split(':');
 const actual=await derive(password,Buffer.from(salt,'hex'),64,options);
 return timingSafeEqual(actual,Buffer.from(hash,'hex'));
}
