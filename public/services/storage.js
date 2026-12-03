const storageKey = 'kaamakaze-workspace-v1';
const empty = { profile: {}, resumes: [], jobs: [] };
function loadWorkspace() {
try {
  return JSON.parse(localStorage.getItem(storageKey)) || empty;
} catch {
  return empty;
}
}
function saveWorkspace(next) { localStorage.setItem(storageKey, JSON.stringify(next)); }
