import { useEffect, useMemo, useState } from 'react';
import * as roleApi from '../../api/roleApi.js';
import { attempt } from '../../api/errorHandler.js';
import AddButton from '../../components/buttons/AddButton.jsx';
import CancelButton from '../../components/buttons/CancelButton.jsx';
import DeleteButton from '../../components/buttons/DeleteButton.jsx';
import SaveButton from '../../components/buttons/SaveButton.jsx';
import EmptyState from '../../components/common/EmptyState.jsx';
import ErrorState from '../../components/common/ErrorState.jsx';
import { EditIcon } from '../../components/common/Icons.jsx';
import LoadingState from '../../components/common/LoadingState.jsx';
import Pagination from '../../components/common/Pagination.jsx';
import SearchInput from '../../components/common/SearchInput.jsx';
import ConfirmationModal, { ModalShell } from '../../components/modals/ConfirmationModal.jsx';
import SuccessModal from '../../components/modals/SuccessModal.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useResource } from '../../hooks/useResource.js';
import { validateRoleName, validateTeamName } from '../../validation/roleValidation.js';

const PAGE_SIZE = 9;
const SUCCESS_MESSAGES = {
  roleAdd: ['Role Added Successfully!', 'The role is now available to staff.'],
  roleEdit: ['Role Updated Successfully!', 'The role name has been updated.'],
  roleDelete: ['Role Deleted Successfully!', 'The role was removed.'],
  teamAdd: ['Team Added Successfully!', 'The team is now available to staff.'],
  teamEdit: ['Team Updated Successfully!', 'The team name has been updated.'],
  teamDelete: ['Team Deleted Successfully!', 'The team was removed.'],
  permissions: ['Permissions Saved Successfully!', 'The selected permissions were assigned to this role.'],
};

function NameDialog({ dialog, onClose, onSave }) {
  const [name, setName] = useState(dialog.item?.name ?? '');
  const [problem, setProblem] = useState('');
  const isRole = dialog.kind === 'role';
  const adding = dialog.mode === 'add';
  const label = isRole ? 'Role Name' : 'Team Name';
  const title = `${adding ? 'Add New' : 'Edit'} ${isRole ? (adding ? 'Role' : 'Role Name') : (adding ? 'Team' : 'Team Name')}`;
  const validate = isRole ? validateRoleName : validateTeamName;

  const submit = async () => {
    const error = validate(name);
    setProblem(error);
    if (error) return;
    const result = await onSave(name.trim());
    if (result?.error) setProblem(result.error);
  };

  return (
    <ModalShell className="role-name-modal">
      <header className="role-name-modal__header"><h2>{title}</h2><p>{adding ? `Add new ${isRole ? 'role' : 'team'} for working staff` : `Edit ${isRole ? 'role' : 'team'} for working staff`}</p></header>
      <label className="field role-name-modal__field" htmlFor="role-team-name">
        <span className="field-label">{label}</span>
        <input autoFocus id="role-team-name" className={`input${problem ? ' has-error' : ''}`} value={name} maxLength={50}
          placeholder={`Enter ${isRole ? 'role' : 'team'} name`} onChange={(event) => { setName(event.target.value); setProblem(''); }} />
        {problem && <span className="field-error" role="alert">{problem}</span>}
      </label>
      <div className="role-name-modal__actions"><CancelButton onClick={onClose}/><SaveButton label="Save" onClick={submit}/></div>
    </ModalShell>
  );
}

function EditIconButton({ label, onClick }) {
  return <button type="button" className="icon-btn icon-btn--orange" aria-label={label} title={label} onClick={onClick}><EditIcon size={15}/></button>;
}

function PermissionMatrix({ rows, actions, editing, onChange }) {
  return (
    <div className="role-permissions__table" role="grid" aria-label="Role permission matrix">
      <div className="role-permissions__row role-permissions__head" role="row"><span role="columnheader">Permission</span>{actions.map((action) => <span role="columnheader" key={action}>{action}</span>)}</div>
      {rows.map((row) => (
        <div className="role-permissions__row" role="row" key={row.module}>
          <span role="rowheader">{row.module}</span>
          {actions.map((action) => <span className="role-permissions__cell" role="gridcell" key={action}>
            <input className="role-permissions__check" type="checkbox" checked={Boolean(row[action])} disabled={!editing}
              aria-label={`${row.module} ${action}`} onChange={() => onChange(row.module, action)} />
          </span>)}
        </div>
      ))}
    </div>
  );
}

export default function RolesPermissions() {
  const { user } = useAuth();
  const isOwner = user?.role === 'Owner';
  const rolesLoad = useResource((signal) => roleApi.listRoles(signal));
  const teamsLoad = useResource((signal) => roleApi.listTeams(signal));
  const catalogueLoad = useResource((signal) => roleApi.listPermissions(signal));
  const roles = rolesLoad.data ?? [];
  const teams = teamsLoad.data ?? [];
  const catalogue = catalogueLoad.data;
  const [selectedRoleId, setSelectedRoleId] = useState(null);
  const [selectedTeamId, setSelectedTeamId] = useState(null);
  const selectedRole = roles.find((role) => role.id === selectedRoleId) ?? roles[0] ?? null;
  const [draftPermissions, setDraftPermissions] = useState([]);
  const [editingPermissions, setEditingPermissions] = useState(false);
  const [permissionQuery, setPermissionQuery] = useState('');
  const [page, setPage] = useState(1);
  const [dialog, setDialog] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [savingPermissions, setSavingPermissions] = useState(false);
  const [problem, setProblem] = useState('');
  const [toast, setToast] = useState(null);
  const [confirmPermissions, setConfirmPermissions] = useState(false);

  useEffect(() => {
    const grants = selectedRole?.permissions ?? [];
    setDraftPermissions((catalogue?.modules ?? []).map((module) => {
      const saved = grants.find((row) => row.module === module);
      return { module, ...Object.fromEntries((catalogue?.actions ?? []).map((action) => [action, Boolean(saved?.[action])])) };
    }));
    setPage(1);
    setEditingPermissions(false);
  }, [selectedRole?.id, selectedRole?.permissions, catalogue]);

  const loading = (rolesLoad.loading && !rolesLoad.data) || (teamsLoad.loading && !teamsLoad.data) || (catalogueLoad.loading && !catalogueLoad.data);
  const reload = () => { rolesLoad.reload(); teamsLoad.reload(); catalogueLoad.reload(); };
  const showSuccess = (key) => setToast({ title: SUCCESS_MESSAGES[key][0], message: SUCCESS_MESSAGES[key][1] });
  const visiblePermissions = useMemo(() => draftPermissions.filter((row) => row.module.toLowerCase().includes(permissionQuery.trim().toLowerCase())), [draftPermissions, permissionQuery]);
  const pageRows = visiblePermissions.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const openDialog = (kind, mode, item = null) => { setProblem(''); setDialog({ kind, mode, item }); };
  const saveName = async (name) => {
    const { kind, mode, item } = dialog;
    const result = await attempt(() => kind === 'role'
      ? (mode === 'add' ? roleApi.createRole(name) : roleApi.updateRole(item.id, name))
      : (mode === 'add' ? roleApi.createTeam(name) : roleApi.updateTeam(item.id, name)));
    if (!result.ok) return { error: result.error };
    setDialog(null);
    setProblem('');
    if (kind === 'role') setSelectedRoleId(result.data.id);
    else setSelectedTeamId(result.data.id);
    reload();
    showSuccess(`${kind}${mode === 'add' ? 'Add' : 'Edit'}`);
    return { ok: true };
  };

  const deleteItem = async () => {
    const target = deleting;
    setDeleting(null);
    const result = await attempt(() => target.kind === 'role' ? roleApi.deleteRole(target.item.id) : roleApi.deleteTeam(target.item.id));
    if (!result.ok) { setProblem(result.error); return; }
    if (target.kind === 'role' && target.item.id === selectedRole?.id) { setSelectedRoleId(null); setEditingPermissions(false); }
    if (target.kind === 'team' && target.item.id === selectedTeamId) setSelectedTeamId(null);
    setProblem('');
    reload();
    showSuccess(`${target.kind}Delete`);
  };

  const changePermission = (module, action) => setDraftPermissions((current) => current.map((row) => row.module === module ? { ...row, [action]: !row[action] } : row));
  const savePermissionChanges = async () => {
    if (!selectedRole) return;
    setConfirmPermissions(false);
    setSavingPermissions(true);
    const result = await attempt(() => roleApi.updateRolePermissions(selectedRole.id, draftPermissions));
    setSavingPermissions(false);
    if (!result.ok) { setProblem(result.error); return; }
    setDraftPermissions(result.data.permissions);
    setEditingPermissions(false);
    setProblem('');
    reload();
    showSuccess('permissions');
  };

  return (
    <section className="panel roles-panel">
      <h2>Role, Team and Permission Details</h2>
      {problem && <ErrorState message={problem}/>}
      {loading && <LoadingState message="Loading roles and permissions..."/>}
      {(rolesLoad.error || teamsLoad.error || catalogueLoad.error) && <ErrorState message={rolesLoad.error || teamsLoad.error || catalogueLoad.error} onRetry={reload}/>}
      {!loading && !rolesLoad.error && !teamsLoad.error && !catalogueLoad.error && (
        <div className="roles-layout">
          <div className="roles-side">
            <section className="role-group">
              <div className="role-group__title"><h3>Roles</h3>{isOwner && <AddButton label="Add Role" onClick={() => openDialog('role', 'add')}/>}</div>
              <div className="role-list">
                {roles.length === 0 ? <EmptyState message={isOwner ? 'No roles yet. Click Add Role to create one.' : 'No roles have been created.'}/> : roles.map((role) => (
                  <div key={role.id} className={`role-list__item${role.id === selectedRole?.id ? ' is-selected' : ''}`}>
                    <button type="button" className="role-list__select" aria-pressed={role.id === selectedRole?.id} onClick={() => { setSelectedRoleId(role.id); setEditingPermissions(false); setProblem(''); }}><span>{role.name}</span></button>
                    {isOwner && <><EditIconButton label={`Edit ${role.name}`} onClick={() => openDialog('role', 'edit', role)}/><DeleteButton label={`Delete ${role.name}`} onClick={() => setDeleting({ kind: 'role', item: role })}/></>}
                  </div>
                ))}
              </div>
            </section>
            <section className="role-group role-group--teams">
              <div className="role-group__title"><h3>Team</h3>{isOwner && <AddButton label="Add Team" onClick={() => openDialog('team', 'add')}/>}</div>
              <div className="role-list">
                {teams.length === 0 ? <EmptyState message={isOwner ? 'No teams yet. Click Add Team to create one.' : 'No teams have been created.'}/> : teams.map((team) => (
                  <div key={team.id} className={`role-list__item${team.id === (selectedTeamId ?? teams[0]?.id) ? ' is-selected' : ''}`}>
                    <button type="button" className="role-list__select" aria-pressed={team.id === (selectedTeamId ?? teams[0]?.id)} onClick={() => setSelectedTeamId(team.id)}><span>{team.name}</span></button>
                    {isOwner && <><EditIconButton label={`Edit ${team.name}`} onClick={() => openDialog('team', 'edit', team)}/><DeleteButton label={`Delete ${team.name}`} onClick={() => setDeleting({ kind: 'team', item: team })}/></>}
                  </div>
                ))}
              </div>
            </section>
          </div>

          {selectedRole && <section className="role-permissions">
            <div className="role-permissions__top">
              <h3>Permission for {selectedRole.name}</h3>
              <SearchInput value={permissionQuery} onChange={(value) => { setPermissionQuery(value); setPage(1); }} placeholder="Search by Permission"/>
              {isOwner && (editingPermissions ? <>
                <CancelButton label="Cancel" className="role-permissions__cancel" onClick={() => { setDraftPermissions(selectedRole.permissions ?? []); setEditingPermissions(false); }}/>
                <SaveButton label="Save" className="role-permissions__save" onClick={() => setConfirmPermissions(true)}/>
              </> : <button type="button" className="btn btn-outline-green role-permissions__update" onClick={() => setEditingPermissions(true)}>Update</button>)}
            </div>
            <PermissionMatrix rows={pageRows} actions={catalogue.actions ?? []} editing={isOwner && editingPermissions && !savingPermissions} onChange={changePermission}/>
            <Pagination page={page} pageSize={PAGE_SIZE} total={visiblePermissions.length} onChange={setPage} label="Permissions"/>
          </section>}
        </div>
      )}

      {dialog && <NameDialog key={`${dialog.kind}-${dialog.mode}-${dialog.item?.id ?? 'new'}`} dialog={dialog} onClose={() => setDialog(null)} onSave={saveName}/>}
      {deleting && <ConfirmationModal className="role-delete-confirm" message={`Click "Delete" to remove this ${deleting.kind === 'role' ? 'Role' : 'Team'}.`}
        confirmLabel="Delete" onConfirm={deleteItem} onCancel={() => setDeleting(null)}>
        <p className="role-delete-confirm__target"><span>{deleting.kind === 'role' ? 'Role' : 'Team'}:</span> {deleting.item.name}</p>
      </ConfirmationModal>}
      {confirmPermissions && <ConfirmationModal className="role-permission-confirm" message="Click ‘Save’ to provide permissions to staff."
        confirmLabel="Save" onConfirm={savePermissionChanges} onCancel={() => setConfirmPermissions(false)}/>}
      {toast && <SuccessModal title={toast.title} message={toast.message} onClose={() => setToast(null)}/>}
    </section>
  );
}
