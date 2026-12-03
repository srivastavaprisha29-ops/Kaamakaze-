/** @template {{id:string}} T @param {T[]} jobs @param {T} job */
function upsertJob(jobs, job) {
  return jobs.some(item => item.id === job.id)
    ? jobs.map(item => item.id === job.id ? job : item)
    : [job, ...jobs];
}

export { upsertJob };
