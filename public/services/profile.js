const fields = {
  name: ['Name', 'Resume heading'],
  contact: ['Contact', 'Contact line'],
  education: ['Education', 'Education section'],
  experience: ['Experience', 'Experience bullets'],
  projects: ['Projects', 'Project highlights'],
  skills: ['Skills', 'Role-relevant skills'],
  notes: ['Notes for Kai', 'Additional evidence for matching sections']
};
/** @param {import('./contracts.js').Profile} profile */
function hasBackground(profile) {
  return /** @type {const} */ (['education', 'experience', 'projects', 'skills', 'notes']).some(key => profile[key]);
}


export { fields, hasBackground };
