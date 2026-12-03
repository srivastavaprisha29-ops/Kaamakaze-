import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createServer } from 'node:net';
import { once } from 'node:events';
import { setTimeout as delay } from 'node:timers/promises';

test('Kai validates inputs and handles mocked provider responses', async () => {
  const socket = createServer();
  socket.listen(0,'127.0.0.1');
  await once(socket,'listening');
  const port = socket.address().port;
  await new Promise(resolve => socket.close(resolve));
  const child = spawn(process.execPath,['--import','./tests/mock-provider.mjs','server.mjs'],{
    env:{...process.env,HOST:'127.0.0.1',PORT:String(port),OPENAI_API_KEY:'test-only-not-a-real-key'},
    stdio:'ignore'
  });
  const base = 'http://127.0.0.1:'+port;
  try {
    let ready = false;
    for(let i=0;i<100;i++){
      try { ready = (await fetch(base+'/api/status')).ok; if(ready) break; } catch {}
      await delay(50);
    }
    assert.ok(ready,'server ready');
    assert.deepEqual(await (await fetch(base+'/api/status')).json(),{ai:true});
    const send = async body => {
      const response = await fetch(base+'/api/resume',{method:'POST',headers:{'content-type':'application/json'},body:typeof body==='string'?body:JSON.stringify(body)});
      return [response.status,await response.json()];
    };
    const payload = {role:'Intern',description:'Networking',profile:{projects:'Built an IPv4 calculator'}};
    assert.deepEqual(await send(payload),[200,{body:'PROJECTS\nBuilt an IPv4 calculator',sources:['projects']}]);
    assert.equal((await send('{bad'))[0],400);
    assert.equal((await send({...payload,role:''}))[0],400);
    assert.equal((await send({...payload,profile:{name:'Taylor'}}))[0],400);
    assert.equal((await send({...payload,role:'x'.repeat(121)}))[0],400);
    for(const [role,status] of [['Quota',503],['Rate',429],['Unauthorized',503],['Malformed',502],['Incomplete',502]]) {
      assert.equal((await send({...payload,role}))[0],status,role);
    }
  } finally {
    child.kill();
    if(child.exitCode===null) await Promise.race([once(child,'exit'),delay(2000)]);
  }
});
