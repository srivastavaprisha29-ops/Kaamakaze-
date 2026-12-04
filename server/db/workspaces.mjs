import {DatabaseSync} from 'node:sqlite';
import {isWorkspace} from '../../public/services/contracts.js';
export function openWorkspaceDatabase(path=':memory:'){
 const db=new DatabaseSync(path);
 db.exec('PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000;');
 const version=db.prepare('PRAGMA user_version').get().user_version;
 if(version>1){db.close();throw new Error('Unsupported database schema');}
 if(version===0) db.exec(`BEGIN IMMEDIATE;
 CREATE TABLE IF NOT EXISTS accounts(id TEXT PRIMARY KEY NOT NULL);
 CREATE TABLE IF NOT EXISTS workspaces(account_id TEXT PRIMARY KEY REFERENCES accounts(id) ON DELETE CASCADE, revision INTEGER NOT NULL CHECK(revision>0), payload TEXT NOT NULL);
 PRAGMA user_version=1; COMMIT;`);
 function account(id){if(typeof id!=='string'||!id.trim()||id.length>200)throw new Error('Invalid account ID');return id;}
 return {
  createAccount(id){db.prepare('INSERT INTO accounts(id) VALUES (?)').run(account(id));},
  read(id){const row=db.prepare('SELECT revision,payload FROM workspaces WHERE account_id=?').get(account(id));return row?{revision:row.revision,workspace:JSON.parse(row.payload)}:null;},
  write(id,expectedRevision,workspace){
   account(id);
   if(!Number.isSafeInteger(expectedRevision)||expectedRevision<0||!isWorkspace(workspace))throw new Error('Invalid workspace update');
   const payload=JSON.stringify(workspace);
   if(Buffer.byteLength(payload)>20*1024*1024)throw new Error('Workspace too large');
   const result=expectedRevision===0?db.prepare('INSERT INTO workspaces(account_id,revision,payload) VALUES (?,1,?) ON CONFLICT(account_id) DO NOTHING').run(id,payload):db.prepare('UPDATE workspaces SET revision=revision+1,payload=? WHERE account_id=? AND revision=?').run(payload,id,expectedRevision);
   return result.changes===1?{ok:true,revision:expectedRevision+1}:{ok:false,reason:'conflict'};
  },
  deleteAccount(id){return db.prepare('DELETE FROM accounts WHERE id=?').run(account(id)).changes===1;},
  close(){db.close();}
 };
}
