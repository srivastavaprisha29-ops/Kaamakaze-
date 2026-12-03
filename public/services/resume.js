import { fields } from './profile.js';
/** @param {import('./contracts.js').Profile} profile @param {import('./contracts.js').Target} target @returns {import('./contracts.js').Draft} */
function localDraft(profile, target) {
  const words = new Set((target.role + ' ' + target.description).toLowerCase().match(/[a-z0-9+#.]{3,}/g) || []);
  const sections = /** @type {const} */ (['experience', 'projects', 'skills', 'education', 'notes']);
  /** @type {(keyof import('./contracts.js').Profile)[]} */
  const sources = /** @type {const} */ (['name', 'contact']).filter(key => profile[key]);
  const content = sources.map(key => profile[key]);
  for (const key of sections) {
    const value = profile[key];
    if (!value) continue;
    const lines = value.split(/\n/).map(line => line.trim()).filter(Boolean);
    /** @param {string} line */
    const score = line => (line.toLowerCase().match(/[a-z0-9+#.]{3,}/g) || []).filter(word => words.has(word)).length;
    if (key === 'skills') lines.sort((a, b) => score(b) - score(a));
    content.push('', (key === 'notes' ? 'ADDITIONAL BACKGROUND' : fields[key][0].toUpperCase()), ...lines);
    sources.push(key);
  }
  return { body: content.join('\n').trim(), sources, mode: 'Local draft' };
}

/** @param {import('./contracts.js').Draft} result @param {import('./contracts.js').Target} target @param {boolean} revision @returns {import('./contracts.js').Resume} */
function newResume(result, target, revision = false) {
  return { ...result, role: target.role, company: target.company, description: target.description, revision, id: crypto.randomUUID(), created: Date.now() };
}


export { localDraft, newResume };
