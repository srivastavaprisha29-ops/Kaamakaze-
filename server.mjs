import {createSemanticRanker} from './server/semantic.mjs';
import {kaiPolicy} from './server/kai-policy.mjs';
import {openBudget,budgetSettings} from './server/budget.mjs';
import {openQuota} from './server/quota.mjs';
import {productionHeaders} from './server/production.mjs';
import {createDiscovery} from './server/discovery/greenhouse.mjs';
import {openWorkspaceDatabase} from './server/db/workspaces.mjs';
import {createAuthService} from './server/auth/service.mjs';
import {createAccountRoutes} from './server/auth/routes.mjs';
import { createServer } from 'node:http';
import { readConfig } from './server/config.mjs';
import { observeRequest } from './server/logging.mjs';
import { send } from './server/http.mjs';
import { createKaiHandler } from './server/kai.mjs';
import { readFile } from 'node:fs/promises';
import { loadEnvFile } from 'node:process';
import { fileURLToPath } from 'node:url';

try {
  loadEnvFile(fileURLToPath(new URL('.env.local', import.meta.url)));
} catch (error) {
  if (error.code !== 'ENOENT') throw new Error('Could not load .env.local.');
}
const {apiKey,model,port,host,environment,production} = readConfig();
const assets = new Map([
  ['/', ['index.html', 'text/html']],
  ['/index.html', ['index.html', 'text/html']],
  ['/style.css', ['style.css', 'text/css']],
  ['/app.js', ['app.js', 'text/javascript']],
  ['/services/contracts.js', ['services/contracts.js', 'text/javascript']],
  ['/services/profile.js', ['services/profile.js', 'text/javascript']],
  ['/services/resume-document.js', ['services/resume-document.js', 'text/javascript']],
  ['/services/resume-review.js', ['services/resume-review.js', 'text/javascript']],
  ['/services/career.js', ['services/career.js', 'text/javascript']],
  ['/services/matching.js', ['services/matching.js', 'text/javascript']],
  ['/services/opportunities.js', ['services/opportunities.js', 'text/javascript']],
  ['/services/ats.js', ['services/ats.js', 'text/javascript']],
  ['/services/resume.js', ['services/resume.js', 'text/javascript']],
  ['/services/applications.js', ['services/applications.js', 'text/javascript']],
  ['/services/storage.js', ['services/storage.js', 'text/javascript']],
  ['/services/evidence.js', ['services/evidence.js', 'text/javascript']],
  ['/services/account-storage.js', ['services/account-storage.js', 'text/javascript']],
  ['/services/account-panel.js', ['services/account-panel.js', 'text/javascript']],
  ['/services/account-draft.js', ['services/account-draft.js', 'text/javascript']],
  ['/services/account-editor.js', ['services/account-editor.js', 'text/javascript']],
  ['/services/account.js', ['services/account.js', 'text/javascript']],
  ['/services/kai.js', ['services/kai.js', 'text/javascript']]
]);
const generate = createKaiHandler({ apiKey, model });

// Opt-in local development only; public deployment remains disabled.
let accountRoutes,db,quota,budget,semantic;
if(production){db=openWorkspaceDatabase(production.path);quota=openQuota(production.path);const policy=kaiPolicy(process.env);const settings=policy?.budget||budgetSettings(process.env);if(settings)budget=openBudget(production.path,settings);accountRoutes=createAccountRoutes({db,auth:await createAuthService(db),origin:production.origin,secure:true,generate:policy?createKaiHandler({apiKey,model,budget,policy}):undefined,quota,registrationEnabled:false,semantic:(semantic=process.env.KAAMAKAZE_SEMANTIC_ENABLED==='1'?createSemanticRanker(process.env.KAAMAKAZE_SEMANTIC_MODEL_DIR||'invalid'):undefined),discovery:createDiscovery({boards:JSON.parse(process.env.KAAMAKAZE_GREENHOUSE_BOARDS||'{}')})});}
if(process.env.KAAMAKAZE_AUTH_LOCAL==='1'){
 if(!['127.0.0.1','::1'].includes(host)||environment==='production'||port===0)throw new Error('Local auth requires loopback and fixed port');
 db=openWorkspaceDatabase(process.env.KAAMAKAZE_DB_PATH||':memory:');
 accountRoutes=createAccountRoutes({db,auth:await createAuthService(db),origin:'http://'+(host==='::1'?'[::1]':host)+':'+port,secure:false,generate,semantic:(semantic=createSemanticRanker(process.env.KAAMAKAZE_SEMANTIC_MODEL_DIR)),discovery:createDiscovery({boards:JSON.parse(process.env.KAAMAKAZE_GREENHOUSE_BOARDS||'{}')})});
}
const server = createServer(async (req, res) => {
  try {
  if(production)productionHeaders(res);
  const path = req.url.split('?')[0];
  observeRequest(req,res,assets.has(path) ? 'asset' : path === '/api/status' ? 'status' : path === '/api/resume' ? 'resume' : 'unknown');
  if(req.method==='GET'&&path==='/healthz')return send(res,200,{ok:true});
  if(accountRoutes && await accountRoutes(req,res,path))return;
  if (req.method === 'GET' && path === '/api/status') return send(res, 200, { ai: Boolean(apiKey)&&!accountRoutes });
  if (req.method === 'POST' && path === '/api/resume') return accountRoutes ? send(res,403,{error:'Use authenticated Kai in account mode.'}) : await generate(req, res);
  const asset = assets.get(path);
  if (req.method !== 'GET' || !asset) return send(res, 404, { error: 'Not found.' });
  try {
    const [file, type] = asset;
    const content = await readFile(new URL('./public/' + file, import.meta.url));
    res.writeHead(200, {
      'Content-Type': type + '; charset=utf-8',
      'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy': "default-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'"
    }).end(content);
  } catch {
    send(res, 500, { error: 'Workspace could not load.' });
  }
  } catch {
    if (!res.headersSent) send(res,500,{error:'Unexpected workspace error.'});
    else res.destroy();
  }
});
server.requestTimeout=30000;server.headersTimeout=15000;server.maxHeadersCount=80;
for(const signal of ['SIGTERM','SIGINT'])process.once(signal,()=>{semantic?.close();server.close(()=>{budget?.close();quota?.close();db?.close();process.exit(0);});setTimeout(()=>process.exit(1),10000).unref();});
server.listen(port,host,()=>console.log(JSON.stringify({event:'server_started',environment,port:server.address().port})));
