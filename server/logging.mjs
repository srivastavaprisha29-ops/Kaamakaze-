import { randomUUID } from 'node:crypto';
export function observeRequest(req,res,route,write = console.log) {
  const id = randomUUID();
  const started = performance.now();
  res.setHeader('X-Request-Id',id);
  res.once('finish',()=>write(JSON.stringify({event:'http_request',id,route,status:res.statusCode,durationMs:Math.round(performance.now()-started)})));
  return id;
}
