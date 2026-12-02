import { request } from './client.js';

export const listPermissions = (signal) => request('GET', '/permissions', { signal });
export const listRoles = (signal) => request('GET', '/roles', { signal });
export const getRole = (id, signal) => request('GET', `/roles/${id}`, { signal });
export const createRole = (name) => request('POST', '/roles', { json: { name } });
export const updateRole = (id, name) => request('PUT', `/roles/${id}`, { json: { name } });
export const deleteRole = (id) => request('DELETE', `/roles/${id}`);
export const updateRolePermissions = (id, permissions) => request('PUT', `/roles/${id}/permissions`, { json: { permissions } });

export const listTeams = (signal) => request('GET', '/teams', { signal });
export const getTeam = (id, signal) => request('GET', `/teams/${id}`, { signal });
export const createTeam = (name) => request('POST', '/teams', { json: { name } });
export const updateTeam = (id, name) => request('PUT', `/teams/${id}`, { json: { name } });
export const deleteTeam = (id) => request('DELETE', `/teams/${id}`);
