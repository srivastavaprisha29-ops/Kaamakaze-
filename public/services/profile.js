const fields = {
  name: ['Name', 'Resume heading'],
  contact: ['Contact', 'Contact line'],
  education: ['Education', 'Education section'],
  experience: ['Experience', 'Experience bullets'],
  projects: ['Projects', 'Project highlights'],
  skills: ['Skills', 'Role-relevant skills'],
  notes: ['Notes for Kai', 'Additional evidence for matching sections']
};
function hasBackground(profile) {
  return ['education', 'experience', 'projects', 'skills', 'notes'].some(key => profile[key]);
}


export { fields, hasBackground };
