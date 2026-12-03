import { fields } from './profile.js';
function localDraft(profile, target) {
  const words = new Set((target.role + ' ' + target.description).toLowerCase().match(/[a-z0-9+#.]{3,}/g) || []);
  const sections = ['experience', 'projects', 'skills', 'education', 'notes'];
  const sources = ['name', 'contact'].filter(key => profile[key]);
  const content = sources.map(key => profile[key]);
  for (const key of sections) {
    if (!profile[key]) continue;
    const lines = profile[key].split(/\n/).map(line => line.trim()).filter(Boolean);
    const score = line => (line.toLowerCase().match(/[a-z0-9+#.]{3,}/g) || []).filter(word => words.has(word)).length;
    if (key === 'skills') lines.sort((a, b) => score(b) - score(a));
    content.push('', (key === 'notes' ? 'ADDITIONAL BACKGROUND' : fields[key][0].toUpperCase()), ...lines);
    sources.push(key);
  }
  return { body: content.join('\n').trim(), sources, mode: 'Local draft' };
}

function newResume(result, target, revision = false) {
  return { ...result, role: target.role, company: target.company, description: target.description, revision, id: crypto.randomUUID(), created: Date.now() };
}


export { localDraft, newResume };
