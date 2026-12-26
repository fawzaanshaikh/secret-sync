import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { api } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useConfirm } from '../context/ConfirmContext.jsx';
import { EnvVarEditor } from '../components/EnvVarEditor.jsx';
import { Accordion } from '../components/Accordion.jsx';

export function ProjectPage() {
  const { projectId } = useParams();
  const { isAdmin } = useAuth();
  const confirm = useConfirm();
  const [project, setProject] = useState(null);
  const [activeBranchId, setActiveBranchId] = useState(null);
  const [newBranchName, setNewBranchName] = useState('');
  const [allUsers, setAllUsers] = useState([]);
  const [newMemberId, setNewMemberId] = useState('');
  const [approvalsInput, setApprovalsInput] = useState(null);
  const [loadError, setLoadError] = useState(false);
  const [loading, setLoading] = useState(true);

  async function refresh() {
    try {
      const data = await api.getProject(projectId);
      setProject(data);
      setActiveBranchId((current) => current ?? data.branches[0]?.id ?? null);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    refresh().catch(() => setLoadError(true));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projectId]);

  useEffect(() => {
    if (!isAdmin) return;
    api.listUsers().then(setAllUsers).catch(() => {
      // surfaced via the global error toast
    });
  }, [isAdmin]);

  useEffect(() => {
    setApprovalsInput(null);
  }, [activeBranchId]);

  async function handleAddMember(e) {
    e.preventDefault();
    if (!newMemberId) return;
    const password = await confirm({
      title: 'Add member',
      message: 'Confirm your password to add this member to the project.',
      confirmLabel: 'Add',
      requirePassword: true,
    });
    if (!password) return;
    try {
      await api.addMember(projectId, Number(newMemberId), password);
      setNewMemberId('');
      await refresh();
    } catch {
      // surfaced via the global error toast
    }
  }

  async function handleRemoveMember(userId, username) {
    const password = await confirm({
      title: 'Remove member',
      message: `Remove ${username} from this project? Confirm your password to continue.`,
      confirmLabel: 'Remove',
      danger: true,
      requirePassword: true,
    });
    if (!password) return;
    try {
      await api.removeMember(projectId, userId, password);
      await refresh();
    } catch {
      // surfaced via the global error toast
    }
  }

  async function handleCreateBranch(e) {
    e.preventDefault();
    try {
      const branch = await api.createBranch(projectId, newBranchName);
      setNewBranchName('');
      await refresh();
      setActiveBranchId(branch.id);
    } catch {
      // surfaced via the global error toast
    }
  }

  async function handleToggleProtection(branch) {
    const password = await confirm({
      title: 'Change branch protection',
      message: `${branch.is_protected ? 'Unprotect' : 'Protect'} branch "${branch.name}"? Confirm your password to continue.`,
      confirmLabel: 'Confirm',
      requirePassword: true,
    });
    if (!password) return;
    try {
      await api.updateBranchProtection(
        projectId,
        branch.id,
        { isProtected: !branch.is_protected, requiredApprovals: branch.required_approvals },
        password
      );
      await refresh();
    } catch {
      // surfaced via the global error toast
    }
  }

  async function handleSaveApprovals(branch) {
    const password = await confirm({
      title: 'Change required approvals',
      message: `Set required approvals on "${branch.name}" to ${approvalsInput}? Confirm your password to continue.`,
      confirmLabel: 'Save',
      requirePassword: true,
    });
    if (!password) return;
    try {
      await api.updateBranchProtection(
        projectId,
        branch.id,
        { isProtected: Boolean(branch.is_protected), requiredApprovals: Number(approvalsInput) },
        password
      );
      setApprovalsInput(null);
      await refresh();
    } catch {
      // surfaced via the global error toast
    }
  }

  if (loading) return <p className="muted">Loading…</p>;
  if (loadError || !project) return <p className="muted">Couldn't load this project.</p>;

  const activeBranch = project.branches.find((b) => b.id === activeBranchId);

  return (
    <div>
      <h1>{project.name}</h1>

      <div className="card">
        <h3>Branches</h3>
        <div className="row-wrap" style={{ marginBottom: 12 }}>
          {project.branches.map((b) => (
            <button
              key={b.id}
              type="button"
              className={`chip${b.id === activeBranchId ? ' active' : ''}`}
              onClick={() => setActiveBranchId(b.id)}
            >
              {b.name} {Boolean(b.is_protected) && <span className="badge badge-protected">protected</span>}
            </button>
          ))}
        </div>

        {isAdmin && (
          <form onSubmit={handleCreateBranch} className="row">
            <input
              className="input mono"
              placeholder="branch-name"
              value={newBranchName}
              onChange={(e) => setNewBranchName(e.target.value)}
              required
            />
            <button type="submit" className="btn">Add branch</button>
          </form>
        )}
      </div>

      {activeBranch && isAdmin && (
        <Accordion title={`Branch settings: ${activeBranch.name}`}>
          <label className="row" style={{ fontSize: '0.9rem' }}>
            <input
              type="checkbox"
              checked={Boolean(activeBranch.is_protected)}
              onChange={() => handleToggleProtection(activeBranch)}
            />
            Protected (require review before changes apply)
          </label>
          {Boolean(activeBranch.is_protected) && (
            <div className="row" style={{ marginTop: 12, alignItems: 'flex-end' }}>
              <div className="form-row" style={{ maxWidth: 200, marginBottom: 0 }}>
                <label htmlFor="approvals">Required approvals</label>
                <input
                  id="approvals"
                  type="number"
                  min={1}
                  max={10}
                  className="input"
                  value={approvalsInput ?? activeBranch.required_approvals}
                  onChange={(e) => setApprovalsInput(e.target.value)}
                />
              </div>
              {approvalsInput !== null && Number(approvalsInput) !== activeBranch.required_approvals && (
                <button type="button" className="btn btn-primary" onClick={() => handleSaveApprovals(activeBranch)}>
                  Save
                </button>
              )}
            </div>
          )}
        </Accordion>
      )}

      {activeBranch && (
        <Accordion title={`Env vars: ${activeBranch.name}`}>
          <EnvVarEditor projectId={projectId} branch={activeBranch} canWrite />
        </Accordion>
      )}

      <Accordion title="Members">
        <div>
          {project.members.map((m) => (
            <div key={m.id} className="member-row spread">
              <div className="row">
                <span className="avatar" aria-hidden="true">{m.username[0]}</span>
                <span>{m.username}</span>
                <span className={`badge ${m.role === 'admin' ? 'badge-protected' : 'badge-neutral'}`}>{m.role}</span>
              </div>
              {isAdmin && (
                <button type="button" className="btn btn-danger" onClick={() => handleRemoveMember(m.id, m.username)}>
                  Remove
                </button>
              )}
            </div>
          ))}
          {project.members.length === 0 && <p className="muted">No members yet.</p>}
        </div>

        {isAdmin && (
          <form onSubmit={handleAddMember} className="row" style={{ marginTop: 12 }}>
            <select
              className="input"
              value={newMemberId}
              onChange={(e) => setNewMemberId(e.target.value)}
            >
              <option value="">Select a user…</option>
              {allUsers
                .filter((u) => !project.members.some((m) => m.id === u.id))
                .map((u) => (
                  <option key={u.id} value={u.id}>{u.username} ({u.role})</option>
                ))}
            </select>
            <button type="submit" className="btn">Add member</button>
          </form>
        )}
      </Accordion>
    </div>
  );
}
