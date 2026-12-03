import { localDraft } from './resume.js';
import { isKaiResponse } from './contracts.js';
/** @param {import('./contracts.js').KaiRequest} payload @param {HTMLElement} status @param {HTMLButtonElement} button @param {boolean} online @returns {Promise<import('./contracts.js').Draft|null>} */
async function generateResume(payload, status, button, online) {
  button.disabled = true;
  status.textContent = 'Working on your resume…';
  try {
    if (!online) {
      if (payload.previous) throw new Error('Feedback-based rewrites require a connected Kai AI server.');
      return localDraft(payload.profile, payload);
    }
    const response = await fetch('api/resume', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(60000)
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || 'Kai could not generate a resume.');
    if (!isKaiResponse(result)) throw new Error('Kai returned an invalid resume.');
    return { ...result, mode: 'Kai AI' };
  } catch (error) {
    status.textContent = error instanceof Error ? (error.name === 'TimeoutError' ? 'Kai took too long. Try again.' : error.message) : 'Kai could not generate a resume.';
    return null;
  } finally {
    button.disabled = false;
  }
}


export { generateResume };
