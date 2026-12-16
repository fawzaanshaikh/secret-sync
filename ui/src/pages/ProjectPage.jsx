import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { api } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { EnvVarEditor } from '../components/EnvVarEditor.jsx';
import { Accordion } from '../components/Accordion.jsx';

export function ProjectPage() {
  const { projectId } = useParams();
  const { isAdmin } = useAuth();
  const [project, setProject] = useState(null);
  const [activeBranchId, setActiveBranchId] = useState(null);
  const [newBranchName, setNewBranchName] = useState('');
  const [allUsers, setAllUsers] = useState([]);
  const [newMemberId, setNewMemberId] = useState('');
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

  async function handleAddMember(e) {
    e.preventDefault();
    if (!newMemberId) return;
    try {
      await api.addMember(projectId, Number(newMemberId));
      setNewMemberId('');
      await refresh();
    } catch {
      // surfaced via the global error toast
    }
  }

  async function handleRemoveMember(userId) {
    try {
      await api.removeMember(projectId, userId);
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
    try {
      await api.updateBranchProtection(projectId, branch.id, {
        isProtected: !branch.is_protected,
        requiredApprovals: branch.required_approvals,
      });
      await refresh();
    } catch {
      // surfaced via the global error toast
    }
  }

  async function handleApprovalsChange(branch, value) {
    try {
      await api.updateBranchProtection(projectId, branch.id, {
        isProtected: Boolean(branch.is_protected),
        requiredApprovals: Number(value),
      });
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
            <div className="form-row" style={{ maxWidth: 200, marginTop: 12, marginBottom: 0 }}>
              <label htmlFor="approvals">Required approvals</label>
              <input
                id="approvals"
                type="number"
                min={1}
                max={10}
                className="input"
                value={activeBranch.required_approvals}
                onChange={(e) => handleApprovalsChange(activeBranch, e.target.value)}
              />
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
                <button type="button" className="btn btn-danger" onClick={() => handleRemoveMember(m.id)}>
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
