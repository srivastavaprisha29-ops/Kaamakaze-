// @ts-check
/** @typedef {Partial<Record<'name'|'contact'|'education'|'experience'|'projects'|'skills'|'notes', string>>} Profile */
/** @typedef {{role:string, company?:string, description:string}} Target */
/** @typedef {{body:string,sources:string[],mode:string}} Draft */
/** @typedef {Draft & Target & {id:string,created:number,revision:boolean,previousId?:string,evidenceSnapshot?:Evidence[],generationBackground?:string}} Resume */
/** @typedef {{id:string,role:string,company:string,status:string,resumeId?:string,applied?:string,outcome?:string,timeline?:string,feedback?:string}} Application */
/** @typedef {{id:string,category:string,title:string,claim:string,source:string,created:number,updated:number,technologies?:string,proficiency?:string,metric?:string,provenance?:string}} Evidence */
/** @typedef {{id:string,role:string,company:string,description:string,url:string,location:string,deadline:string,created:number}} Opportunity */
/** @typedef {{id:string,opportunityId:string,question:string,answer:string,created:number,category?:string,difficulty?:string,previousId?:string}} InterviewPractice */
/** @typedef {{id:string,opportunityId:string,kind:string,body:string,created:number}} Communication */
/** @typedef {{id:string,opportunityId:string,term:string,action:string,done:boolean}} LearningTask */
/** @typedef {{profile:Profile,resumes:Resume[],jobs:Application[],evidence?:Evidence[],opportunities?:Opportunity[],practice?:InterviewPractice[],communications?:Communication[],learning?:LearningTask[]}} Workspace */
/** @typedef {Target & {profile:Profile,previous?:string,feedback?:string}} KaiRequest */
/** @typedef {{body:string,sources:string[]}} KaiResponse */
/** @param {unknown} value @returns {value is Record<string, unknown>} */
function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}
/** @param {unknown} value @returns {value is string} */
function isText(value) { return typeof value === 'string'; }
/** @param {Record<string,unknown>} value @param {string[]} keys */
function optionalTexts(value, keys) {
  return keys.every(key => value[key] === undefined || isText(value[key]));
}
/** @param {unknown} value @returns {value is Profile} */
function isProfile(value) {
  return isRecord(value) && optionalTexts(value,['name','contact','education','experience','projects','skills','notes']);
}
/** @param {unknown} value @returns {value is KaiResponse} */
function isKaiResponse(value) {
  return isRecord(value) && isText(value.body) && value.body.trim().length > 0 &&
    value.body.length <= 30000 && Array.isArray(value.sources) && value.sources.every(isText);
}
/** @param {unknown} value @returns {value is Resume} */
function isResume(value) {
  return isRecord(value) && isText(value.id) && !!value.id && isText(value.role) &&
    isText(value.description) && isText(value.body) && Array.isArray(value.sources) &&
    value.sources.every(isText) && isText(value.mode) && typeof value.revision === 'boolean' &&
    typeof value.created === 'number' && Number.isFinite(value.created) &&
    optionalTexts(value,['company','previousId','generationBackground']) && (value.generationBackground === undefined || (isText(value.generationBackground) && value.generationBackground.length <= 100000)) && (value.evidenceSnapshot === undefined || (Array.isArray(value.evidenceSnapshot) && value.evidenceSnapshot.length <= 20 && value.evidenceSnapshot.every(isEvidence) && new Set(value.evidenceSnapshot.map(item=>item.id)).size===value.evidenceSnapshot.length));
}
/** @param {unknown} value @returns {value is Application} */
function isApplication(value) {
  return isRecord(value) && isText(value.id) && !!value.id && isText(value.role) &&
    isText(value.company) && isText(value.status) &&
    optionalTexts(value,['resumeId','applied','outcome','timeline','feedback']);
}
/** @param {unknown} value @returns {value is Workspace} */
function isWorkspace(value) {
  return isRecord(value) && isProfile(value.profile) &&
    (value.communications===undefined||(Array.isArray(value.communications)&&value.communications.length<=1000&&value.communications.every(isCommunication)&&new Set(value.communications.map(x=>x.id)).size===value.communications.length)) &&
    (value.learning===undefined||(Array.isArray(value.learning)&&value.learning.length<=1000&&value.learning.every(isLearningTask)&&new Set(value.learning.map(x=>x.id)).size===value.learning.length)) &&
    (value.practice === undefined || (Array.isArray(value.practice) && value.practice.length<=1000 && value.practice.every(isPractice) && new Set(value.practice.map(x=>x.id)).size===value.practice.length)) &&
    (value.opportunities === undefined || (Array.isArray(value.opportunities) && value.opportunities.length<=1000 && value.opportunities.every(isOpportunity) && new Set(value.opportunities.map(o=>o.id)).size===value.opportunities.length)) &&
    (value.evidence === undefined || (Array.isArray(value.evidence) && value.evidence.length <= 1000 && value.evidence.every(isEvidence) && new Set(value.evidence.map(item=>item.id)).size === value.evidence.length)) &&
    Array.isArray(value.resumes) && value.resumes.every(isResume) &&
    Array.isArray(value.jobs) && value.jobs.every(isApplication) &&
    new Set(value.resumes.map(item=>item.id)).size === value.resumes.length &&
    new Set(value.jobs.map(item=>item.id)).size === value.jobs.length;
}

export { isRecord, isText, isProfile, isKaiResponse, isResume, isApplication, isWorkspace };

export const profileLimits = Object.freeze({name:120,contact:400,education:8000,experience:8000,projects:8000,skills:8000,notes:30000});
export const targetLimits = Object.freeze({role:120,company:120,description:10000,previous:30000,feedback:5000});
/** @param {unknown} value @returns {value is KaiRequest} */
export function isKaiRequest(value) {
  if (!isRecord(value) || !isProfile(value.profile)) return false;
  const profile = value.profile;
  return isText(value.role) && !!value.role.trim() &&
    isText(value.description) && !!value.description.trim() &&
    Object.entries(targetLimits).every(([key,limit]) => {
      const field = value[key];
      return field === undefined || (isText(field) && field.length <= limit);
    }) &&
    Object.entries(profileLimits).every(([key,limit]) => {
      const field = /** @type {Record<string,unknown>} */ (profile)[key];
      return field === undefined || (isText(field) && field.length <= limit);
    }) &&
    (!!value.previous || Object.entries(profile).some(([key,field]) => Object.hasOwn(profileLimits,key) && key !== 'name' && key !== 'contact' && !!field?.trim()));
}

export const evidenceCategories = Object.freeze(['Education','Experience','Project','Skill','Certification','Award','Research','Other']);
/** @param {unknown} value @returns {value is Evidence} */
export function isEvidence(value) {
 return isRecord(value) && isText(value.id) && !!value.id && isText(value.category) && evidenceCategories.includes(value.category) &&
 isText(value.title) && !!value.title.trim() && value.title.length <= 160 &&
 isText(value.claim) && !!value.claim.trim() && value.claim.length <= 4000 &&
 isText(value.source) && value.source.length <= 1000 &&
 optionalTexts(value,['technologies','proficiency','metric','provenance']) &&
 (value.technologies === undefined || (isText(value.technologies) && value.technologies.length <= 500)) &&
 (value.metric === undefined || (isText(value.metric) && value.metric.length <= 500)) &&
 (value.proficiency === undefined || ['','Beginner','Intermediate','Advanced','Expert'].some(level=>level===value.proficiency)) &&
 (value.provenance === undefined || ['','Self-reported','Source referenced','Externally reviewed (self-reported)'].some(level=>level===value.provenance)) &&
 typeof value.created === 'number' && Number.isFinite(value.created) &&
 typeof value.updated === 'number' && Number.isFinite(value.updated) && value.updated >= value.created;
}

/** @param {unknown} value @returns {value is Opportunity} */
export function isOpportunity(value){
 if(!isRecord(value)||!isText(value.id)||!value.id||!isText(value.role)||!value.role.trim()||value.role.length>120||!isText(value.company)||!value.company.trim()||value.company.length>120||!isText(value.description)||!value.description.trim()||value.description.length>10000||!isText(value.url)||value.url.length>2000||!isText(value.location)||value.location.length>200||!isText(value.deadline)||typeof value.created!=='number'||!Number.isFinite(value.created))return false;
 if(value.deadline&&!/^\d{4}-\d{2}-\d{2}$/.test(value.deadline))return false;
 try{const url=new URL(value.url);return url.protocol==='https:'&&!url.username&&!url.password;}catch{return false;}
}

/** @param {unknown} value @returns {value is InterviewPractice} */
export function isPractice(value){return isRecord(value)&&isText(value.id)&&!!value.id&&isText(value.opportunityId)&&!!value.opportunityId&&isText(value.question)&&!!value.question.trim()&&value.question.length<=1000&&isText(value.answer)&&!!value.answer.trim()&&value.answer.length<=10000&&optionalTexts(value,['category','difficulty','previousId'])&&(value.category===undefined||['behavioral','technical','situational'].some(x=>x===value.category))&&(value.difficulty===undefined||['foundation','advanced'].some(x=>x===value.difficulty))&&typeof value.created==='number'&&Number.isFinite(value.created);}

/** @param {unknown} v @returns {v is Communication} */
export function isCommunication(v){return isRecord(v)&&isText(v.id)&&!!v.id&&isText(v.opportunityId)&&!!v.opportunityId&&['cover','followup'].some(k=>k===v.kind)&&isText(v.body)&&!!v.body.trim()&&v.body.length<=30000&&typeof v.created==='number'&&Number.isFinite(v.created);}
/** @param {unknown} v @returns {v is LearningTask} */
export function isLearningTask(v){return isRecord(v)&&isText(v.id)&&!!v.id&&isText(v.opportunityId)&&!!v.opportunityId&&isText(v.term)&&!!v.term.trim()&&v.term.length<=500&&isText(v.action)&&!!v.action.trim()&&v.action.length<=4000&&typeof v.done==='boolean';}
