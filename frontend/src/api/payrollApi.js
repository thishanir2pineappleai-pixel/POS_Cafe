import { download, request, requestPage } from './client.js';
export { download as downloadFile };

export const payrollSummary = (query, signal) => request('GET', '/payroll/summary', { query, signal });
export const payrollOverview = (query, signal) => request('GET', '/payroll/overview', { query, signal });
export const listPayroll = (query, signal) => requestPage('GET', '/payroll/records', { query, signal });
export const getPayroll = (id, signal) => request('GET', `/payroll/records/${id}`, { signal });
export const createPayroll = (body) => request('POST', '/payroll/records', { json: body });
export const updatePayroll = (id, body) => request('PUT', `/payroll/records/${id}`, { json: body });
export const payPayroll = (id) => request('POST', `/payroll/records/${id}/pay`);
export const exportPayroll = (query) => download('/payroll/records/export', { query });
