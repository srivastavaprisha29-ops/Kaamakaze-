import {productionSettings} from './production.mjs';
export function readConfig(env = process.env) {
  const port = Number(env.PORT || 3000);
  if (!Number.isInteger(port) || port < 0 || port > 65535) throw new Error('Invalid PORT.');
  const environment = env.NODE_ENV || 'development';
  if (!['development','test','staging','production'].includes(environment)) throw new Error('Invalid NODE_ENV.');
  const host = env.HOST || '127.0.0.1';
  const apiKey = env.OPENAI_API_KEY?.trim();
  const model = env.OPENAI_MODEL?.trim() || 'gpt-4.1-mini';
  // Until authentication exists, prevent exposing a paid endpoint publicly.
  const production=productionSettings(env);
  if (apiKey && !production && !['127.0.0.1','::1','localhost'].includes(host)) throw new Error('Kai requires a loopback host until authentication is implemented.');
  return {port,host,environment,apiKey,model,production};
}
