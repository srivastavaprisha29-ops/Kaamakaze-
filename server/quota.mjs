import {DatabaseSync} from 'node:sqlite';
export function openQuota(path,{dailyGlobal=30,dailyAccount=5,now=Date.now}={}){
 if(!Number.isSafeInteger(dailyGlobal)||dailyGlobal<1||dailyGlobal>10000||!Number.isSafeInteger(dailyAccount)||dailyAccount<1||dailyAccount>dailyGlobal)throw new Error('Invalid quota');
 const db=new DatabaseSync(path);db.exec('PRAGMA busy_timeout=5000; CREATE TABLE IF NOT EXISTS kai_quota(day TEXT NOT NULL, scope TEXT NOT NULL, count INTEGER NOT NULL CHECK(count>=0), PRIMARY KEY(day,scope));');
 const read=db.prepare('SELECT count FROM kai_quota WHERE day=? AND scope=?');
 const increment=db.prepare('INSERT INTO kai_quota(day,scope,count) VALUES(?,?,1) ON CONFLICT(day,scope) DO UPDATE SET count=count+1');
 return {reserve(id){if(typeof id!=='string'||!id||id.length>200)throw new Error('Invalid account');const day=new Date(now()).toISOString().slice(0,10),scope='account:'+id;db.exec('BEGIN IMMEDIATE');try{if((read.get(day,'global')?.count||0)>=dailyGlobal||(read.get(day,scope)?.count||0)>=dailyAccount){db.exec('ROLLBACK');return false;}increment.run(day,'global');increment.run(day,scope);db.prepare('DELETE FROM kai_quota WHERE day<?').run(day);db.exec('COMMIT');return true;}catch(e){db.exec('ROLLBACK');throw e;}},close(){db.close();}};
}
