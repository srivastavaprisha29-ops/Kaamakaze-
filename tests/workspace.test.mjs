import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const flatten = source => source.replace(/^import .*;$/gm, '').replace(/^export \{.*\};$/gm, '').replace(/^export (?=(?:const|let|function|class)\b)/gm, '');
const source = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
function workspace(storageSeed = null) {
  const saved = new Map();
  if (storageSeed !== null) saved.set('kaamakaze-workspace-v1', storageSeed);
  const elements = new Map();
  const node = () => ({
    value: '', textContent: '', hidden: false, open: false,
    dataset: {}, children: [], elements: {},
    append(...children) { this.children.push(...children); },
    replaceChildren(...children) { this.children = children; },
    setAttribute() {}, addEventListener() {}, reset() {}, close() {}, showModal() {},
    focus() {}, querySelectorAll() { return []; }
  });
  const get = selector => {
    if (!elements.has(selector)) elements.set(selector, node());
    return elements.get(selector);
  };
  // The script registers UI handlers at evaluation time; DOM stubs let us test
  // pure draft and persistence flows without an external browser dependency.
  const ctx = {
    document: { querySelector: get, querySelectorAll: () => [], createElement: () => node() },
    localStorage: {
      getItem: key => saved.get(key) ?? null,
      setItem: (key, value) => saved.set(key, value)
    },
    fetch: async () => ({ ok: true, json: async () => ({ ai: false }) }),
    AbortSignal, crypto, Date, FormData: class {},
    Option: class {},
    setTimeout, clearTimeout,
    window: { confirm: () => true },
    URL, Blob, console
  };
  get('#folder-filter').value = 'all';
  get('#profile-form').elements = {};
  get('#job-form').elements = { status: { value: 'Planning' }, resumeId: node() };
  vm.createContext(ctx);
  vm.runInContext(flatten(readFileSync(new URL('../public/services/contracts.js', import.meta.url), 'utf8')), ctx);
  vm.runInContext(flatten(readFileSync(new URL('../public/services/profile.js', import.meta.url), 'utf8')), ctx, { filename: 'public/services/profile.js' });
  vm.runInContext(flatten(readFileSync(new URL('../public/services/resume.js', import.meta.url), 'utf8')), ctx, { filename: 'public/services/resume.js' });
  vm.runInContext(flatten(readFileSync(new URL('../public/services/applications.js', import.meta.url), 'utf8')), ctx, { filename: 'public/services/applications.js' });
  vm.runInContext(flatten(readFileSync(new URL('../public/services/storage.js', import.meta.url), 'utf8')), ctx, { filename: 'public/services/storage.js' });
  vm.runInContext(flatten(readFileSync(new URL('../public/services/kai.js', import.meta.url), 'utf8')), ctx, { filename: 'public/services/kai.js' });
  vm.runInContext(flatten(readFileSync(new URL('../public/services/evidence.js', import.meta.url), 'utf8')), ctx, { filename: 'public/services/evidence.js' });
  vm.runInContext(flatten(source), ctx, { filename: 'public/app.js' });
  return { ctx, saved, get, evaluate: expression => vm.runInContext(expression, ctx) };
}
test('local drafts use supplied evidence only, track sources and rank skill lines', () => {
  const { evaluate } = workspace();
  const result = evaluate(`localDraft(
    { name: 'Taylor', contact: 't@example.com', projects: 'Built an IPv4 calculator', skills: 'Painting\\nPython networking\\nLinux' },
    { role: 'Network Intern', description: 'Python networking and Linux tools' }
  )`);
  assert.match(result.body, /^Taylor\nt@example.com/);
  assert.match(result.body, /PROJECTS\nBuilt an IPv4 calculator/);
  assert.ok(result.body.indexOf('Python networking') < result.body.indexOf('Painting'));
  assert.equal(result.mode, 'Local draft');
  assert.deepEqual([...result.sources], ['name', 'contact', 'projects', 'skills']);
  assert.doesNotMatch(result.body, /Worked at Acme/);
});

test('new resume creates distinct version ID and preserves job details', () => {
  const { evaluate } = workspace();
  const first = evaluate(`newResume({ body: 'Evidence', sources: ['projects'], mode: 'Local draft' },
    { role: 'Research Intern', company: 'Example Lab', description: 'Research and code' })`);
  const next = evaluate(`newResume({ body: 'Revised', sources: [], mode: 'Kai AI' },
    { role: 'Research Intern', company: 'Example Lab', description: 'Research and code' }, true)`);
  assert.notEqual(first.id, next.id);
  assert.equal(first.company, 'Example Lab');
  assert.equal(first.description, 'Research and code');
  assert.equal(first.revision, false);
  assert.equal(next.revision, true);
});

test('saved workspace reloads and malformed storage falls back to an empty workspace', () => {
  const first = workspace();
  assert.equal(first.evaluate(`commit({ profile: { name: 'Taylor' }, resumes: [], jobs: [] })`), true);
  const reloaded = workspace(first.saved.get('kaamakaze-workspace-v1'));
  assert.equal(reloaded.evaluate('data.profile.name'), 'Taylor');
  const corrupt = workspace('{not valid json}');
  assert.equal(corrupt.evaluate('data.resumes.length'), 0);
  assert.equal(corrupt.evaluate('data.jobs.length'), 0);
});

test('application tracker saves and updates by stable ID without duplicating records', () => {
  const { evaluate } = workspace();
  evaluate(`commit({ profile: {}, resumes: [], jobs: [{ id: 'job-1', role: 'Intern', company: 'A', status: 'Applied' }] })`);
  const changed = evaluate(`updatedJobs({ id: 'job-1', role: 'Intern', company: 'A', status: 'Interviewing' })`);
  assert.equal(changed.length, 1);
  assert.equal(changed[0].status, 'Interviewing');
  const added = evaluate(`updatedJobs({ id: 'job-2', role: 'Researcher', company: 'B', status: 'Planning' })`);
  assert.equal(added.length, 2);
  assert.equal(added[0].id, 'job-2');
});

test('malformed workspace is preserved and cannot be overwritten', () => {
  for (const raw of ['{bad','{}','{"profile":{"name":12},"resumes":[],"jobs":[]}']) {
    const w = workspace(raw);
    assert.equal(w.evaluate('workspaceRecoveryRequired'), true);
    assert.equal(w.evaluate('commit({profile:{},resumes:[],jobs:[]})'), false);
    assert.equal(w.saved.get('kaamakaze-workspace-v1'), raw);
  }
});
test('invalid writes and duplicate IDs are rejected', () => {
  const w = workspace();
  assert.equal(w.evaluate('commit({profile:{name:12},resumes:[],jobs:[]})'), false);
  assert.equal(w.evaluate('isWorkspace({profile:{},resumes:[],jobs:[{id:"a",role:"R",company:"C",status:"Applied"},{id:"a",role:"R",company:"C",status:"Applied"}]})'), false);
});

test('versioned and legacy backups restore without discarding original data', () => {
  const w = workspace('{"profile":{"name":"Original"},"resumes":[],"jobs":[]}');
  const raw = w.evaluate('exportWorkspace({profile:{name:"Restored"},resumes:[],jobs:[]})');
  assert.equal(JSON.parse(raw).schemaVersion,1);
  w.ctx.backup = raw;
  assert.equal(w.evaluate('restoreWorkspace(backup).profile.name'),'Restored');
  assert.equal(JSON.parse(w.saved.get('kaamakaze-workspace-v1-recovery')).profile.name,'Original');
  assert.throws(()=>w.evaluate('restoreWorkspace(backup)'),/recovery copy/);
  assert.equal(w.evaluate('parseWorkspaceBackup(JSON.stringify({profile:{},resumes:[],jobs:[]})).jobs.length'),0);
});
test('invalid restore leaves original untouched and corrupt data can be recovered', () => {
  const w = workspace('{bad');
  assert.throws(()=>w.evaluate('restoreWorkspace("{}")'));
  assert.equal(w.saved.get('kaamakaze-workspace-v1'),'{bad');
  w.evaluate('restoreWorkspace(JSON.stringify({profile:{name:"Recovered"},resumes:[],jobs:[]}))');
  assert.equal(w.evaluate('workspaceRecoveryRequired'),false);
  assert.equal(w.saved.get('kaamakaze-workspace-v1-recovery'),'{bad');
});
