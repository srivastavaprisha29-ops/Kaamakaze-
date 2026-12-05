import {execFileSync} from 'node:child_process';
import {test,expect} from '@playwright/test';
test('authenticated career workflow persists and remains separate from guest',async({page},testInfo)=>{
 await page.goto('/');const panel=page.locator('#account-panel');await expect(panel).toBeVisible();
 const username='test_'+Date.now();const password='test-password-12345';
 async function credentials(){await panel.locator('[name=username]').fill(username);await panel.locator('[name=password]').fill(password);}
 await credentials();await panel.getByRole('button',{name:'Register',exact:true}).click();await expect(panel.locator('#account-message')).toContainText('Registered');
 await credentials();await panel.getByRole('button',{name:'Log in',exact:true}).click();await expect(panel.locator('#account-controls')).toBeVisible();
 await panel.locator('#account-edit').click();await expect(panel.locator('#account-editor')).toBeVisible();
 await panel.locator('#account-profile-form [name=name]').fill('Account Test');await panel.locator('#account-profile-form [name=skills]').fill('Python networking');await panel.getByRole('button',{name:'Save profile draft'}).click();await expect(panel.locator('#account-editor-status')).toContainText('Profile draft saved');
 await panel.locator('#account-evidence-form [name=title]').fill('Python networking project');await panel.locator('#account-evidence-form [name=claim]').fill('Built a Python networking simulator');await panel.getByRole('button',{name:'Save evidence draft'}).click();await expect(panel.locator('#account-editor-status')).toContainText('Evidence draft saved');
 await panel.locator('#account-resume-form [name=role]').fill('Network intern');await panel.locator('#account-resume-form [name=description]').fill('Python networking');await panel.locator('#account-resume-form [name=useEvidence]').check();await panel.getByRole('button',{name:'Generate local resume'}).click();await expect(panel.locator('#account-editor-status')).toContainText('Local resume saved');await expect(panel.locator('#account-resume-body')).toHaveValue(/Python networking/);
 await panel.locator('#account-resume-analyze').click();await expect(panel.locator('#account-resume-analysis')).toContainText('Lexical job-description coverage: 100%');
 await panel.locator('#account-resume-weighted').click();await expect(panel.locator('#account-resume-analysis')).toContainText('Weighted lexical coverage: 100%');
 await panel.locator('#account-resume-structure').click();await expect(panel.locator('#account-section-editor')).toBeVisible();await panel.locator('#account-section-apply').click();await expect(panel.locator('#account-editor-status')).toContainText('Sections applied');
 await panel.locator('#account-resume-preview').click();await expect(page.locator('#resume-print-root')).toBeVisible();await expect(page.locator('#resume-print-root')).toContainText('Python networking');await panel.locator('#account-resume-template').selectOption('compact');await panel.locator('#account-resume-preview').click();await expect(page.locator('#resume-print-root')).toHaveClass(/resume-template-compact/);
 const pdfPath=testInfo.outputPath('resume.pdf');await page.pdf({path:pdfPath,preferCSSPageSize:true});const extracted=execFileSync('pdftotext',[pdfPath,'-'],{encoding:'utf8'});expect(extracted).toContain('Account Test');expect(extracted).toContain('Python networking');expect(extracted).not.toContain('Save application draft');
 const original=await panel.locator('#account-resume-body').inputValue();await panel.locator('#account-resume-body').fill('Account Test\nPROJECTS\n'+Array.from({length:100},(_,i)=>'Project entry '+i+' demonstrates networking implementation.').join('\n'));await panel.locator('#account-resume-preview').click();await expect(page.locator('#resume-print-root')).toContainText('Project entry 99');const longPath=testInfo.outputPath('long-resume.pdf');await page.pdf({path:longPath,preferCSSPageSize:true});const longText=execFileSync('pdftotext',[longPath,'-'],{encoding:'utf8'});expect(longText).toContain('Project entry 0');expect(longText).toContain('Project entry 99');const info=execFileSync('pdfinfo',[longPath],{encoding:'utf8'});expect(Number(info.match(/Pages:\s+(\d+)/)[1])).toBeGreaterThan(1);await panel.locator('#account-resume-body').fill(original);
 await panel.locator('#account-resume-review').click();await expect(panel.locator('#account-resume-analysis')).toContainText('Formatting observations:');
 await panel.locator('#account-resume-compare').click();await expect(panel.locator('#account-resume-analysis')).toContainText('No linked previous version');
 await panel.locator('#account-job-form [name=role]').fill('Network intern');await panel.locator('#account-job-form [name=company]').fill('Example lab');await panel.locator('#account-job-form [name=resumeId]').selectOption({index:1});await panel.getByRole('button',{name:'Save application draft'}).click();await expect(panel.locator('#account-editor-status')).toContainText('Application draft saved');
 page.on('dialog',d=>d.accept());await panel.locator('#account-sync-draft').click();await expect(panel.locator('#account-editor-status')).toContainText('Draft synchronized');
 const remote=await page.evaluate(async()=>await (await fetch('/api/workspace')).json());expect(remote.workspace.profile.name).toBe('Account Test');expect(remote.workspace.resumes[0].evidenceSnapshot).toHaveLength(1);expect(remote.workspace.jobs[0].resumeId).toBe(remote.workspace.resumes[0].id);
 await panel.locator('#account-logout').click();await expect(panel.locator('#account-editor')).toBeHidden();expect(await page.evaluate(()=>localStorage.getItem('kaamakaze-workspace-v1')||'')).not.toContain('Account Test');
});
test('automatic sync and explicit remote conflict recovery',async({page})=>{
 await page.goto('/');const panel=page.locator('#account-panel');await expect(panel).toBeVisible();
 const username='sync_'+Date.now(),password='test-password-12345';
 async function credentials(){await panel.locator('[name=username]').fill(username);await panel.locator('[name=password]').fill(password);}
 await credentials();await panel.getByRole('button',{name:'Register',exact:true}).click();await expect(panel.locator('#account-message')).toContainText('Registered');
 await credentials();await panel.getByRole('button',{name:'Log in',exact:true}).click();await expect(panel.locator('#account-controls')).toBeVisible();
 await panel.locator('#account-edit').click();await expect(panel.locator('#account-editor')).toBeVisible();
 const name=panel.locator('#account-profile-form [name=name]');
 await name.fill('First saved');await panel.getByRole('button',{name:'Save profile draft'}).click();await expect(panel.locator('#account-editor-status')).toContainText('Profile draft saved');
 await panel.locator('#account-autosync').check();await expect(panel.locator('#account-autosync-status')).toHaveText('Saved draft synchronized.',{timeout:15000});
 const first=await page.evaluate(async()=>await (await fetch('/api/workspace')).json());expect(first.workspace.profile.name).toBe('First saved');
 await panel.locator('#account-autosync').uncheck();
 await name.fill('Local conflict');await panel.getByRole('button',{name:'Save profile draft'}).click();await expect(panel.locator('#account-editor-status')).toContainText('Profile draft saved');
 const status=await page.evaluate(async()=>{const current=await (await fetch('/api/workspace')).json();return (await fetch('/api/workspace',{method:'PUT',headers:{'Content-Type':'application/json','X-Workspace-Account':current.accountId},body:JSON.stringify({revision:current.revision,workspace:{...current.workspace,profile:{name:'Remote conflict'}}})})).status;});expect(status).toBe(200);
 page.on('dialog',d=>d.accept());await panel.locator('#account-sync-draft').click();await expect(panel.locator('#account-editor-status')).toContainText('Conflict');
 await panel.locator('#account-compare').click();await expect(panel.locator('#account-conflict')).toBeVisible();await expect(panel.locator('#account-conflict-local')).toHaveValue(/Local conflict/);await expect(panel.locator('#account-conflict-remote')).toHaveValue(/Remote conflict/);
 await panel.locator('#account-keep-remote').click();await expect(name).toHaveValue('Remote conflict');await expect(panel.locator('#account-editor-status')).toHaveText('Remote workspace restored.');
});
