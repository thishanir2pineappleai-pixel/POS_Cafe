import { download, request, requestPage } from './client.js';
export { download as downloadFile };

export const listAttendance = (query, signal) => requestPage('GET', '/attendance', { query, signal });
export const attendanceSummary = (query, signal) => request('GET', '/attendance/summary', { query, signal });
export const checkIn = (staffId) => request('POST', '/attendance/check-in', { json: { staffId } });
export const checkOut = (staffId) => request('POST', '/attendance/check-out', { json: { staffId } });
export const staffAttendance = (staffId, query, signal) => request('GET', `/attendance/staff/${staffId}`, { query, signal });
export const listLeaves = (query, signal) => requestPage('GET', '/attendance/leaves', { query, signal });
export const leaveSummary = (query, signal) => request('GET', '/attendance/leaves/summary', { query, signal });
export const getLeave = (id, signal) => request('GET', `/attendance/leaves/${id}`, { signal });
export const createLeave = (body) => request('POST', '/attendance/leaves', { json: body });
export const updateLeave = (id, body) => request('PUT', `/attendance/leaves/${id}`, { json: body });
export const deleteLeave = (id) => request('DELETE', `/attendance/leaves/${id}`);
export const exportAttendance = (query) => download('/attendance/export', { query });
export const exportLeaves = (query) => download('/attendance/leaves/export', { query });
