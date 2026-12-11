import {send} from '../http.mjs';
import {sessionCookie} from './session.mjs';
async function body(req){
 if(req.headers['content-type']?.split(';')[0]!=='application/json')throw new Error('Invalid content type');
 let size=0;const chunks=[];
 for await(const chunk of req){size+=chunk.length;if(size>20*1024*1024)throw new Error('Body too large');chunks.push(chunk);}
 const value=JSON.parse(Buffer.concat(chunks).toString('utf8'));
 if(!value||typeof value!=='object'||Array.isArray(value))throw new Error('Invalid body');return value;
}
export function createAccountRoutes({auth,db,origin,secure=true,generate,discovery,registrationEnabled=true,quota,semantic}){
 const usage=new Map();
 if(new URL(origin).origin!==origin)throw new Error('Invalid origin');
 return async(req,res,path)=>{
  if(!['/api/auth/register','/api/auth/login','/api/auth/logout','/api/auth/session','/api/auth/delete','/api/workspace','/api/account/resume','/api/account/discovery','/api/account/semantic'].includes(path))return false;
  const reply=(status,value)=>{send(res,status,value);return true;};
  if(!['GET','POST','PUT'].includes(req.method))return reply(405,{error:'Method not allowed'});
  if(req.method!=='GET'&&req.headers.origin!==origin)return reply(403,{error:'Origin rejected'});
  const tokens=(req.headers.cookie||'').split(';').map(x=>x.trim()).filter(x=>x.startsWith('kaamakaze_session='));
  const token=tokens.length===1?tokens[0].slice('kaamakaze_session='.length):null;
  const id=auth.authenticate(token);
  if(path==='/api/auth/session'&&req.method==='GET')return reply(200,{authenticated:Boolean(id),accountId:id||null});
  if(path==='/api/auth/logout'&&req.method==='POST'){auth.logout(token);res.setHeader('Set-Cookie','kaamakaze_session=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0'+(secure?'; Secure':''));return reply(200,{ok:true});}
  if((path==='/api/auth/register'||path==='/api/auth/login')&&req.method==='POST'){
   if(path.endsWith('/register')&&!registrationEnabled)return reply(403,{error:'Registration disabled'});
   let input;try{input=await body(req);}catch{return reply(400,{error:'Invalid request'});}
   const network=req.socket.remoteAddress||'unknown';
   if(typeof input.password!=='string'||Buffer.byteLength(input.password)<12||Buffer.byteLength(input.password)>1024)return reply(400,{error:'Invalid credentials'});
   const result=path.endsWith('/register')?await auth.register(input.username,input.password,network):await auth.login(input.username,input.password,network);
   if(!result)return reply(401,{error:'Authentication request rejected'});
   if(typeof result==='string')res.setHeader('Set-Cookie',sessionCookie(result,{secure}));
   return reply(200,{ok:true});
  }
  if(path==='/api/auth/delete'){
   if(req.method!=='POST')return reply(405,{error:'Method not allowed'});if(!id)return reply(401,{error:'Authentication required'});if(req.headers['x-workspace-account']!==id)return reply(403,{error:'Account changed'});let input;try{input=await body(req);}catch{return reply(400,{error:'Invalid request'});}if(input.confirmation!=='DELETE ACCOUNT'||typeof input.password!=='string'||Buffer.byteLength(input.password)<12||Buffer.byteLength(input.password)>1024)return reply(400,{error:'Explicit confirmation and password required'});if(!await auth.deleteAccount(id,input.password,req.socket.remoteAddress||'unknown'))return reply(403,{error:'Deletion rejected'});res.setHeader('Set-Cookie','kaamakaze_session=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0'+(secure?'; Secure':''));return reply(200,{ok:true});
  }
  if(path==='/api/account/semantic'){
   if(req.method!=='POST')return reply(405,{error:'Method not allowed'});
   if(!id)return reply(401,{error:'Authentication required'});
   if(req.headers['x-workspace-account']!==id)return reply(403,{error:'Account changed'});
   if(!semantic)return reply(503,{error:'Local semantic model unavailable'});
   let input;try{input=await body(req);}catch{return reply(400,{error:'Invalid request'});}
   try{const scores=await semantic(input);if(auth.authenticate(token)!==id)return reply(401,{error:'Session changed'});return reply(200,{scores});}catch{return reply(503,{error:'Semantic inference unavailable or input exceeds limits'});}
  }
  if(path==='/api/account/discovery'){
   if(req.method!=='POST')return reply(405,{error:'Method not allowed'});
   if(!id)return reply(401,{error:'Authentication required'});
   if(req.headers['x-workspace-account']!==id)return reply(403,{error:'Account changed'});
   if(!discovery)return reply(503,{error:'Discovery disabled'});
   let input;try{input=await body(req);}catch{return reply(400,{error:'Invalid request'});}
   if(input.source===undefined)return reply(200,{sources:discovery.sources()});
   if(!discovery.sources().some(s=>s.id===input.source))return reply(400,{error:'Unknown source'});
   try{return reply(200,{items:await discovery.load(input.source)});}catch{return reply(502,{error:'Source unavailable'});}
  }
  if(path==='/api/account/resume'){
   if(req.method!=='POST')return reply(405,{error:'Method not allowed'});
   if(!id)return reply(401,{error:'Authentication required'});
   if(req.headers['x-workspace-account']!==id)return reply(403,{error:'Account changed'});
   if(!generate)return reply(503,{error:'Kai unavailable'});
   const now=Date.now();for(const [key,v] of usage)if(v.until<=now)usage.delete(key);
   if(!usage.has(id)&&usage.size>=10000)return reply(429,{error:'Try later'});
   const entry=usage.get(id)||{count:0,until:now+3600000};if(entry.count>=10)return reply(429,{error:'Hourly account limit reached'});entry.count++;usage.set(id,entry);
   if(quota&&!quota.reserve(id))return reply(429,{error:'Daily AI request limit reached'});
   await generate(req,res);return true;
  }
  if(path==='/api/workspace'){
   if(!id)return reply(401,{error:'Authentication required'});
   if(req.method==='GET')return reply(200,{...(db.read(id)||{revision:0,workspace:null}),accountId:id});
   if(req.method==='PUT'){if(req.headers['x-workspace-account']!==id)return reply(403,{error:'Account changed'});let input;try{input=await body(req);}catch{return reply(400,{error:'Invalid request'});}
    let result;try{result=db.write(id,input.revision,input.workspace);}catch{return reply(400,{error:'Invalid workspace update'});}
    return reply(result.ok?200:409,result);
   }
  }
  return reply(405,{error:'Method not allowed'});
 };
}
