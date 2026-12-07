import {DatabaseSync,backup} from 'node:sqlite';
import {randomUUID} from 'node:crypto';
import {openWorkspaceDatabase} from './db/workspaces.mjs';
import {hashPassword} from './auth/password.mjs';
import {isAbsolute} from 'node:path';
import {open,unlink} from 'node:fs/promises';
export async function provision(path,username,password){if(!isAbsolute(path)||!/^[a-zA-Z0-9_.-]{3,64}$/.test(username))throw new Error('Invalid provisioning input');const hash=await hashPassword(password);const db=openWorkspaceDatabase(path);try{db.createCredential(randomUUID(),username.toLowerCase(),hash);}finally{db.close();}}
export async function backupDatabase(source,destination){if(!isAbsolute(source)||!isAbsolute(destination)||source===destination)throw new Error('Distinct absolute paths required');const file=await open(destination,'wx',0o600);await file.close();let db;try{db=new DatabaseSync(source,{readOnly:true});await backup(db,destination);verifyDatabase(destination);}catch(error){await unlink(destination).catch(()=>{});throw error;}finally{db?.close();}}
export function verifyDatabase(path){const db=new DatabaseSync(path,{readOnly:true});try{if(db.prepare('PRAGMA integrity_check').get().integrity_check!=='ok'||db.prepare('PRAGMA foreign_key_check').all().length)throw new Error('Database integrity failure');if(db.prepare('PRAGMA user_version').get().user_version!==2)throw new Error('Unexpected schema');return true;}finally{db.close();}}

// Offline operator operation: stop all application instances first to invalidate sessions.
export function deleteOfflineAccount(path,username,confirmation){if(!isAbsolute(path)||typeof username!=='string'||!/^[a-zA-Z0-9_.-]{3,64}$/.test(username)||confirmation!=='DELETE:'+username.toLowerCase())throw new Error('Explicit account confirmation required');const db=openWorkspaceDatabase(path);try{const record=db.findCredential(username.toLowerCase());if(!record)return false;return db.deleteAccount(record.id);}finally{db.close();}}
