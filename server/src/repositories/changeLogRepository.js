import { getDb } from '../db/connection.js';

export const changeLogRepository = {
  // One row per key touched by a batch, recorded at the same moment the
  // change actually takes effect (direct apply, or proposal approval).
  recordBatch({ projectId, branchId, changes, actorId, source, proposalId = null }) {
    const db = getDb();
    const insert = db.prepare(
      `INSERT INTO change_log (project_id, branch_id, key, action, actor_id, source, proposal_id)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    );
    const tx = db.transaction((items) => {
      for (const change of items) {
        insert.run(projectId, branchId, change.key, change.action, actorId, source, proposalId);
      }
    });
    tx(changes);
  },

  // Recent activity feed, scoped to projects the user can see (admins see all).
  listRecent({ userId, role, limit }) {
    const db = getDb();
    const rows =
      role === 'admin'
        ? db
            .prepare(
              `SELECT cl.*, p.name AS project_name, b.name AS branch_name, u.username AS actor_username
               FROM change_log cl
               JOIN projects p ON p.id = cl.project_id
               JOIN branches b ON b.id = cl.branch_id
               LEFT JOIN users u ON u.id = cl.actor_id
               ORDER BY cl.created_at DESC
               LIMIT ?`
            )
            .all(limit)
        : db
            .prepare(
              `SELECT cl.*, p.name AS project_name, b.name AS branch_name, u.username AS actor_username
               FROM change_log cl
               JOIN projects p ON p.id = cl.project_id
               JOIN branches b ON b.id = cl.branch_id
               JOIN project_members pm ON pm.project_id = cl.project_id AND pm.user_id = ?
               LEFT JOIN users u ON u.id = cl.actor_id
               ORDER BY cl.created_at DESC
               LIMIT ?`
            )
            .all(userId, limit);
    return rows;
  },

  // Change counts grouped by calendar day (UTC), for the dashboard's activity
  // chart. Days with zero changes are simply absent; the caller zero-fills.
  countByDay({ userId, role, days }) {
    const db = getDb();
    const since = `-${days} days`;
    const rows =
      role === 'admin'
        ? db
            .prepare(
              `SELECT date(created_at) AS day, COUNT(*) AS count FROM change_log
               WHERE created_at >= datetime('now', ?)
               GROUP BY day`
            )
            .all(since)
        : db
            .prepare(
              `SELECT date(cl.created_at) AS day, COUNT(*) AS count FROM change_log cl
               JOIN project_members pm ON pm.project_id = cl.project_id AND pm.user_id = ?
               WHERE cl.created_at >= datetime('now', ?)
               GROUP BY day`
            )
            .all(userId, since);
    return rows;
  },
};
