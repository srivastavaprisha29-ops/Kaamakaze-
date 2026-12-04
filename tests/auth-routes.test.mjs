import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {openWorkspaceDatabase} from '../server/db/workspaces.mjs';
import {createAuthService} from '../server/auth/service.mjs';
import {createAccountRoutes} from '../server/auth/routes.mjs';
test('protected workspace rejects anonymous and cross-origin writes and isolates accounts',async()=>{
 const db=openWorkspaceDatabase();const auth=await createAuthService(db);
 const password='a long test password';
 await auth.register('alice',password,'test');await auth.register('bob',password,'test');
 const a=await auth.login('alice',password,'test'),b=await auth.login('bob',password,'test');
 let route;const server=createServer((req,res)=>route(req,res,req.url));
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const origin='http://127.0.0.1:'+server.address().port;route=createAccountRoutes({auth,db,origin,secure:false});
 const call=(token,method='GET',from=origin)=>fetch(origin+'/api/workspace',{method,headers:{...(token?{cookie:'kaamakaze_session='+token}:{}),origin:from,'x-workspace-account':auth.authenticate(token)||'','content-type':'application/json'},...(method==='PUT'?{body:JSON.stringify({revision:0,workspace:{profile:{name:'Alice'},resumes:[],jobs:[]}})}:{})});
 try{assert.equal((await call(null)).status,401);assert.equal((await call(a,'PUT','https://other.example')).status,403);assert.equal((await call(a,'PUT')).status,200);assert.equal((await call(a,'PUT')).status,409);assert.equal((await (await call(b)).json()).workspace,null);}finally{await new Promise(resolve=>server.close(resolve));db.close();}
});
