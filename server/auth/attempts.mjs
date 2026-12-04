export function createAttemptLimiter({now=Date.now,windowMs=15*60*1000,limit=5,capacity=10000}={}){
 if(![windowMs,limit,capacity].every(n=>Number.isSafeInteger(n)&&n>0))throw new Error('Invalid limiter configuration');
 const entries=new Map();
 return {take(key){
  if(typeof key!=='string'||!key||key.length>512)return false;
  const time=now();
  for(const [id,entry] of entries)if(entry.until<=time)entries.delete(id);
  let entry=entries.get(key);
  if(!entry){if(entries.size>=capacity)return false;entry={count:0,until:time+windowMs};entries.set(key,entry);}
  if(entry.count>=limit)return false;
  entry.count++;return true;
 }};
}
