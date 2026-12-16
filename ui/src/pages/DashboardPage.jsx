import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client.js';
import { StatTile } from '../components/StatTile.jsx';
import { ActivityBarChart } from '../components/ActivityBarChart.jsx';
import { timeAgo } from '../lib/timeAgo.js';
import { fillDailyCounts } from '../lib/dailyBuckets.js';

const CHART_DAYS = 7;

function actionBadgeClass(action) {
  if (action === 'delete') return 'badge-rejected';
  if (action === 'add') return 'badge-approved';
  return 'badge-pending';
}

export function DashboardPage() {
  const [projects, setProjects] = useState([]);
  const [pending, setPending] = useState([]);
  const [activity, setActivity] = useState([]);
  const [daily, setDaily] = useState([]);
  const [loading, setLoading] = useState(true);

  async function refresh() {
    try {
      const [projectList, pendingList, activityList, dailyList] = await Promise.all([
        api.listProjects(),
        api.listPendingProposals(),
        api.listRecentActivity(10),
        api.listDailyActivity(CHART_DAYS),
      ]);
      setProjects(projectList);
      setPending(pendingList);
      setActivity(activityList);
      setDaily(fillDailyCounts(dailyList, CHART_DAYS));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    refresh().catch(() => {
      // surfaced via the global error toast
    });
  }, []);

  if (loading) return <p className="muted">Loading…</p>;

  const totalEnvVars = projects.reduce((sum, p) => sum + p.env_var_count, 0);
  const totalRecentChanges = projects.reduce((sum, p) => sum + p.recent_change_count, 0);

  return (
    <div>
      <h1>Dashboard</h1>

      <div className="stats-row" style={{ marginBottom: 16 }}>
        <StatTile label={`project${projects.length === 1 ? '' : 's'}`} value={projects.length} />
        <StatTile label="env vars" value={totalEnvVars} />
        <StatTile label="changes in last 7 days" value={totalRecentChanges} />
      </div>

      <div className="card">
        <h3>Activity, last {CHART_DAYS} days</h3>
        <ActivityBarChart data={daily} />
      </div>

      <div className="card">
        <h3>Pending reviews</h3>
        {pending.length === 0 && <p className="muted">Nothing awaiting review.</p>}
        {pending.map((p) => (
          <Link key={p.id} to="/review" className="activity-row-link">
            <div className="activity-row spread">
              <div>
                <strong>{p.branch_name}</strong> <span className="muted">in {p.project_name}</span>
                <div className="muted">
                  proposed by {p.proposer_username} &middot; {p.changes.length} change{p.changes.length === 1 ? '' : 's'}
                </div>
              </div>
              <span className="muted">{timeAgo(p.created_at)}</span>
            </div>
          </Link>
        ))}
      </div>

      <div className="card">
        <h3>Recent activity</h3>
        {activity.length === 0 && <p className="muted">No changes yet.</p>}
        {activity.map((a) => (
          <div key={a.id} className="activity-row spread">
            <div className="row">
              <span className={`badge ${actionBadgeClass(a.action)}`}>{a.action}</span>
              <span className="mono">{a.key}</span>
              <span className="muted">in {a.branch_name} &middot; {a.project_name}</span>
            </div>
            <div className="row">
              <span className="muted">{a.actor_username ?? 'unknown'}</span>
              <span className="muted">{timeAgo(a.created_at)}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
