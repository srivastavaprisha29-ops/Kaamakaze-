import { isWorkspace, isRecord } from './contracts.js';
const storageKey = 'kaamakaze-workspace-v1';
let workspaceRecoveryRequired = false;
/** @returns {import('./contracts.js').Workspace} */
function loadWorkspace() {
  try {
    const raw = localStorage.getItem(storageKey);
    if (raw === null) return { profile: {}, resumes: [], jobs: [] };
    const parsed = JSON.parse(raw);
    if (isWorkspace(parsed)) return parsed;
  } catch {}
  // Never overwrite an unreadable original with an empty fallback.
  workspaceRecoveryRequired = true;
  return { profile: {}, resumes: [], jobs: [] };
}
/** @param {import('./contracts.js').Workspace} next */
function saveWorkspace(next) {
  if (workspaceRecoveryRequired) throw new Error('Workspace recovery required.');
  if (!isWorkspace(next)) throw new Error('Invalid workspace.');
  localStorage.setItem(storageKey, JSON.stringify(next));
}

const recoveryKey = storageKey + '-recovery';
/** @param {string} raw @returns {import('./contracts.js').Workspace} */
function parseWorkspaceBackup(raw) {
  const parsed = JSON.parse(raw);
  const candidate = isRecord(parsed) && Object.hasOwn(parsed, 'schemaVersion')
    ? (parsed.schemaVersion === 1 ? parsed.workspace : null) : parsed;
  if (!isWorkspace(candidate)) throw new Error('Unsupported or invalid workspace backup.');
  return candidate;
}
/** @param {import('./contracts.js').Workspace} next */
function exportWorkspace(next) {
  if (!isWorkspace(next)) throw new Error('Invalid workspace.');
  return JSON.stringify({schemaVersion:1,workspace:next}, null, 2);
}
/** @param {string} raw @returns {import('./contracts.js').Workspace} */
function restoreWorkspace(raw) {
  const next = parseWorkspaceBackup(raw);
  const original = localStorage.getItem(storageKey);
  if (original !== null) {
    if (localStorage.getItem(recoveryKey) !== null) throw new Error('Download and clear the previous recovery copy first.');
    localStorage.setItem(recoveryKey, original);
  }
  localStorage.setItem(storageKey, JSON.stringify(next));
  workspaceRecoveryRequired = false;
  return next;
}

export { storageKey, recoveryKey, workspaceRecoveryRequired, loadWorkspace, saveWorkspace, parseWorkspaceBackup, exportWorkspace, restoreWorkspace };
