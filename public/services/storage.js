const storageKey = 'kaamakaze-workspace-v1';
let workspaceRecoveryRequired = false;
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
function saveWorkspace(next) {
  if (workspaceRecoveryRequired) throw new Error('Workspace recovery required.');
  if (!isWorkspace(next)) throw new Error('Invalid workspace.');
  localStorage.setItem(storageKey, JSON.stringify(next));
}
