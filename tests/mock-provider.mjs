// Preloaded only by the test subprocess; never used in production.
const original = globalThis.fetch;
globalThis.fetch = async (url, options) => {
  if (String(url) !== 'https://api.openai.com/v1/chat/completions') return original(url, options);
  const input = JSON.parse(JSON.parse(options.body).messages[1].content);
  if (input.role === 'Quota') return Response.json({error:{code:'insufficient_quota'}},{status:429});
  if (input.role === 'Rate') return Response.json({}, {status:429});
  if (input.role === 'Unauthorized') return Response.json({}, {status:401});
  if (input.role === 'Malformed') return Response.json({choices:[{finish_reason:'stop',message:{content:'not json'}}]});
  if (input.role === 'Incomplete') return Response.json({choices:[{finish_reason:'length'}]});
  return Response.json({choices:[{finish_reason:'stop',message:{content:JSON.stringify({body:'PROJECTS\n'+input.profile.projects,sources:['projects','projects','invented']})}}]});
};
