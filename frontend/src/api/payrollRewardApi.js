import { download, request, requestPage } from './client.js';

const endpoints = { rewards: '/payroll/rewards', deductions: '/payroll/deductions' };
const entryApi = (kind) => {
  const path = endpoints[kind];
  return {
    list: (query, signal) => requestPage('GET', path, { query, signal }),
    get: (id, signal) => request('GET', `${path}/${id}`, { signal }),
    create: (body) => request('POST', path, { json: body }),
    update: (id, body) => request('PUT', `${path}/${id}`, { json: body }),
    remove: (id) => request('DELETE', `${path}/${id}`),
    export: (query) => download(`${path}/export`, { query }),
  };
};
export const rewardsApi = entryApi('rewards');
export const deductionsApi = entryApi('deductions');
export default rewardsApi;
