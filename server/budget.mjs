import {DatabaseSync} from 'node:sqlite';
export function openBudget(path,{dailyMicros,requestMicros,now=Date.now}={}){
 if(!Number.isSafeInteger(dailyMicros)||!Number.isSafeInteger(requestMicros)||requestMicros<1||dailyMicros<requestMicros)throw new Error('Invalid budget configuration');
 const db=new DatabaseSync(path);db.exec('PRAGMA busy_timeout=5000; CREATE TABLE IF NOT EXISTS kai_budget(day TEXT PRIMARY KEY, reserved INTEGER NOT NULL CHECK(reserved>=0));');
 const get=db.prepare('SELECT reserved FROM kai_budget WHERE day=?'),write=db.prepare('INSERT INTO kai_budget(day,reserved) VALUES(?,?) ON CONFLICT(day) DO UPDATE SET reserved=excluded.reserved');
 return {reserve(){const day=new Date(now()).toISOString().slice(0,10);db.exec('BEGIN IMMEDIATE');try{const used=get.get(day)?.reserved||0;if(used>dailyMicros-requestMicros){db.exec('ROLLBACK');return false;}write.run(day,used+requestMicros);db.exec('COMMIT');return true;}catch(e){db.exec('ROLLBACK');throw e;}},close(){db.close();}};
}
export function budgetSettings(env){if(env.KAAMAKAZE_KAI_BUDGET_ENABLED!=='1')return null;const dailyMicros=Number(env.KAAMAKAZE_KAI_DAILY_MICROS),requestMicros=Number(env.KAAMAKAZE_KAI_REQUEST_MICROS);if(!Number.isSafeInteger(dailyMicros)||!Number.isSafeInteger(requestMicros)||requestMicros<1||dailyMicros<requestMicros)throw new Error('Invalid budget configuration');return {dailyMicros,requestMicros};}
