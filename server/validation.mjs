const profileLimits = { name: 120, contact: 400, education: 8000, experience: 8000, projects: 8000, skills: 8000, notes: 30000 };
const targetLimits = { role: 120, company: 120, description: 10000, previous: 30000, feedback: 5000 };
function selectStrings(value, limits) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Invalid resume inputs.');
  return Object.fromEntries(Object.entries(limits).flatMap(([key, limit]) => {
    if (value[key] === undefined) return [];
    if (typeof value[key] !== 'string' || value[key].length > limit) throw new Error('Invalid input for ' + key + '.');
    return value[key].trim() ? [[key, value[key].trim()]] : [];
  }));
}

export async function readInput(req) {
  let size = 0;
  const chunks = [];
  for await (const chunk of req.iterator({ destroyOnReturn: false })) {
    size += chunk.length;
    if (size > 512 * 1024) {
      req.resume();
      throw new Error('Resume inputs exceed the size limit.');
    }
    chunks.push(chunk);
  }
  const input = JSON.parse(Buffer.concat(chunks).toString('utf8'));
  const target = selectStrings(input, targetLimits);
  const profile = selectStrings(input.profile, profileLimits);
  if (!target.role || !target.description) throw new Error('Enter a role and a job description.');
  if (!target.previous && !Object.keys(profile).some(key => key !== 'name' && key !== 'contact')) throw new Error('Add some profile background.');
  return { ...target, profile };
}

