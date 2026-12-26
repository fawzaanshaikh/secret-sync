import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useConfirm } from '../context/ConfirmContext.jsx';

export function ProjectsPage() {
  const { isAdmin } = useAuth();
  const confirm = useConfirm();
  const [projects, setProjects] = useState([]);
  const [newProjectName, setNewProjectName] = useState('');
  const [loading, setLoading] = useState(true);

  async function refresh() {
    try {
      setProjects(await api.listProjects());
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    refresh().catch(() => {
      // surfaced via the global error toast
    });
  }, []);

  async function handleCreateProject(e) {
    e.preventDefault();
    const password = await confirm({
      title: 'Create project',
      message: `Create project "${newProjectName}"? Confirm your password to continue.`,
      confirmLabel: 'Create',
      requirePassword: true,
    });
    if (!password) return;
    try {
      await api.createProject(newProjectName, password);
      setNewProjectName('');
      await refresh();
    } catch {
      // surfaced via the global error toast
    }
  }

  async function handleDeleteProject(e, project) {
    e.preventDefault();
    e.stopPropagation();
    const password = await confirm({
      title: 'Delete project',
      message: `Delete project "${project.name}"? This removes all its branches and env vars. This cannot be undone.`,
      confirmLabel: 'Delete',
      danger: true,
      requirePassword: true,
    });
    if (!password) return;
    try {
      await api.deleteProject(project.id, password);
      await refresh();
    } catch {
      // surfaced via the global error toast
    }
  }

  if (loading) return <p className="muted">Loading…</p>;

  return (
    <div>
      <h1>Projects</h1>

      {isAdmin && (
        <form onSubmit={handleCreateProject} className="card row" style={{ alignItems: 'flex-end' }}>
          <div className="form-row" style={{ flex: 1, marginBottom: 0 }}>
            <label htmlFor="new-project">New project</label>
            <input
              id="new-project"
              className="input"
              value={newProjectName}
              onChange={(e) => setNewProjectName(e.target.value)}
              placeholder="project-name"
              required
            />
          </div>
          <button type="submit" className="btn btn-primary">Create</button>
        </form>
      )}

      <div className="stack stack-lg" style={{ marginTop: 16 }}>
        {projects.length === 0 && <p className="muted">No projects yet.</p>}
        {projects.map((project) => (
          <Link key={project.id} to={`/projects/${project.id}`} className="card-link">
            <div className="card spread">
              <div>
                <strong>{project.name}</strong>
                <div className="muted">Created {new Date(project.created_at).toLocaleDateString()}</div>
              </div>
              <div className="row">
                <span className="badge badge-neutral">{project.env_var_count} env var{project.env_var_count === 1 ? '' : 's'}</span>
                {project.recent_change_count > 0 && (
                  <span className="badge badge-pending">{project.recent_change_count} recent change{project.recent_change_count === 1 ? '' : 's'}</span>
                )}
                {isAdmin && (
                  <button
                    type="button"
                    className="btn btn-danger"
                    onClick={(e) => handleDeleteProject(e, project)}
                  >
                    Delete
                  </button>
                )}
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
