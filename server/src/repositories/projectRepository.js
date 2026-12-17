import { getDb } from '../db/connection.js';

const RECENT_CHANGE_WINDOW_DAYS = 7;

export const projectRepository = {
  create({ name, createdBy }) {
    const db = getDb();
    const result = db
      .prepare('INSERT INTO projects (name, created_by) VALUES (?, ?)')
      .run(name, createdBy);
    db.prepare('INSERT INTO project_members (project_id, user_id) VALUES (?, ?)').run(
      result.lastInsertRowid,
      createdBy
    );
    return this.findById(result.lastInsertRowid);
  },

  findById(id) {
    return getDb().prepare('SELECT * FROM projects WHERE id = ?').get(id);
  },

  // Includes env var count (across all branches) and a recent-change count
  // (change_log rows in the last RECENT_CHANGE_WINDOW_DAYS), for the dashboard/projects list.
  listForUser(userId, role) {
    const db = getDb();
    const countsSql = `
      (SELECT COUNT(*) FROM env_vars ev JOIN branches b ON b.id = ev.branch_id WHERE b.project_id = p.id) AS env_var_count,
      (SELECT COUNT(*) FROM change_log cl WHERE cl.project_id = p.id AND cl.created_at >= datetime('now', '-${RECENT_CHANGE_WINDOW_DAYS} days')) AS recent_change_count
    `;
    if (role === 'admin') {
      return db.prepare(`SELECT p.*, ${countsSql} FROM projects p ORDER BY p.created_at DESC`).all();
    }
    return db
      .prepare(
        `SELECT p.*, ${countsSql} FROM projects p
         JOIN project_members pm ON pm.project_id = p.id
         WHERE pm.user_id = ?
         ORDER BY p.created_at DESC`
      )
      .all(userId);
  },

  isMember(projectId, userId) {
    const row = getDb()
      .prepare('SELECT 1 FROM project_members WHERE project_id = ? AND user_id = ?')
      .get(projectId, userId);
    return Boolean(row);
  },

  addMember(projectId, userId) {
    getDb()
      .prepare('INSERT OR IGNORE INTO project_members (project_id, user_id) VALUES (?, ?)')
      .run(projectId, userId);
  },

  removeMember(projectId, userId) {
    getDb().prepare('DELETE FROM project_members WHERE project_id = ? AND user_id = ?').run(projectId, userId);
  },

  delete(projectId) {
    getDb().prepare('DELETE FROM projects WHERE id = ?').run(projectId);
  },

  listMembers(projectId) {
    return getDb()
      .prepare(
        `SELECT u.id, u.username, u.role FROM users u
         JOIN project_members pm ON pm.user_id = u.id
         WHERE pm.project_id = ?`
      )
      .all(projectId);
  },
};
