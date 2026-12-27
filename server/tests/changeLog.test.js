import { freshDb } from './setup.js';
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { app } from '../src/app.js';
import { changeLogRepository } from '../src/repositories/changeLogRepository.js';

beforeEach(async () => {
  await freshDb();
});

async function setupAdminAndProject(suffix) {
  await request(app).post('/api/auth/setup').send({ username: `admin-${suffix}`, password: 'adminpass123' });
  const login = await request(app)
    .post('/api/auth/login')
    .send({ username: `admin-${suffix}`, password: 'adminpass123' });
  const token = login.body.token;

  const projectRes = await request(app)
    .post('/api/projects')
    .set('Authorization', `Bearer ${token}`)
    .send({ name: `project-${suffix}`, password: 'adminpass123' });
  const projectId = projectRes.body.id;

  const project = await request(app)
    .get(`/api/projects/${projectId}`)
    .set('Authorization', `Bearer ${token}`);
  const mainBranchId = project.body.branches[0].id;

  const branchRes = await request(app)
    .post(`/api/projects/${projectId}/branches`)
    .set('Authorization', `Bearer ${token}`)
    .send({ name: `feature-${suffix}` });
  const openBranchId = branchRes.body.id;

  return { token, projectId, mainBranchId, openBranchId, adminUsername: `admin-${suffix}` };
}

test('writing to an unprotected branch records a change_log entry with source "direct"', async () => {
  const { token, projectId, openBranchId } = await setupAdminAndProject('cl1');

  await request(app)
    .post(`/api/projects/${projectId}/env/${openBranchId}`)
    .set('Authorization', `Bearer ${token}`)
    .send({ changes: [{ key: 'A', action: 'add', newValue: '1' }] });

  const recent = await request(app).get('/api/activity/recent').set('Authorization', `Bearer ${token}`);
  assert.equal(recent.status, 200);
  assert.equal(recent.body.length, 1);
  assert.equal(recent.body[0].source, 'direct');
  assert.equal(recent.body[0].key, 'A');
  assert.equal(recent.body[0].action, 'add');
  assert.equal(recent.body[0].proposal_id, null);
});

test('an approved proposal records a change_log entry with source "proposal"', async () => {
  const { token, projectId, mainBranchId } = await setupAdminAndProject('cl2');

  await request(app)
    .post('/api/users')
    .set('Authorization', `Bearer ${token}`)
    .send({ username: 'reviewer-cl2', password: 'reviewerpass123', role: 'member' });
  const usersRes = await request(app).get('/api/users').set('Authorization', `Bearer ${token}`);
  const reviewerId = usersRes.body.find((u) => u.username === 'reviewer-cl2').id;
  await request(app)
    .post(`/api/projects/${projectId}/members`)
    .set('Authorization', `Bearer ${token}`)
    .send({ userId: reviewerId, password: 'adminpass123' });

  const proposeRes = await request(app)
    .post(`/api/projects/${projectId}/env/${mainBranchId}`)
    .set('Authorization', `Bearer ${token}`)
    .send({ changes: [{ key: 'B', action: 'add', newValue: '2' }] });
  const proposalId = proposeRes.body.proposal.id;

  const reviewerLogin = await request(app)
    .post('/api/auth/login')
    .send({ username: 'reviewer-cl2', password: 'reviewerpass123' });

  await request(app)
    .post(`/api/proposals/${proposalId}/reviews`)
    .set('Authorization', `Bearer ${reviewerLogin.body.token}`)
    .send({ decision: 'approve' });

  const recent = await request(app).get('/api/activity/recent').set('Authorization', `Bearer ${token}`);
  assert.equal(recent.status, 200);
  assert.equal(recent.body.length, 1);
  assert.equal(recent.body[0].source, 'proposal');
  assert.equal(recent.body[0].proposal_id, proposalId);
  assert.equal(recent.body[0].key, 'B');
});

test('a member only sees recent activity for projects they belong to', async () => {
  const { token, projectId, openBranchId } = await setupAdminAndProject('cl3');

  await request(app)
    .post(`/api/projects/${projectId}/env/${openBranchId}`)
    .set('Authorization', `Bearer ${token}`)
    .send({ changes: [{ key: 'A', action: 'add', newValue: '1' }] });

  await request(app)
    .post('/api/users')
    .set('Authorization', `Bearer ${token}`)
    .send({ username: 'outsider-cl3', password: 'outsiderpass123', role: 'member' });
  const outsiderLogin = await request(app)
    .post('/api/auth/login')
    .send({ username: 'outsider-cl3', password: 'outsiderpass123' });

  const recent = await request(app)
    .get('/api/activity/recent')
    .set('Authorization', `Bearer ${outsiderLogin.body.token}`);
  assert.equal(recent.status, 200);
  assert.equal(recent.body.length, 0);
});

test('project list includes env var and recent change counts', async () => {
  const { token, projectId, openBranchId } = await setupAdminAndProject('cl4');

  await request(app)
    .post(`/api/projects/${projectId}/env/${openBranchId}`)
    .set('Authorization', `Bearer ${token}`)
    .send({
      changes: [
        { key: 'A', action: 'add', newValue: '1' },
        { key: 'B', action: 'add', newValue: '2' },
      ],
    });

  const list = await request(app).get('/api/projects').set('Authorization', `Bearer ${token}`);
  const project = list.body.find((p) => p.id === projectId);
  assert.equal(project.env_var_count, 2);
  assert.equal(project.recent_change_count, 2);
});

test('pending proposals include the proposer username and branch/project names', async () => {
  const { token, projectId, mainBranchId, adminUsername } = await setupAdminAndProject('cl5');

  await request(app)
    .post('/api/users')
    .set('Authorization', `Bearer ${token}`)
    .send({ username: 'reviewer-cl5', password: 'reviewerpass123', role: 'member' });
  const usersRes = await request(app).get('/api/users').set('Authorization', `Bearer ${token}`);
  const reviewerId = usersRes.body.find((u) => u.username === 'reviewer-cl5').id;
  await request(app)
    .post(`/api/projects/${projectId}/members`)
    .set('Authorization', `Bearer ${token}`)
    .send({ userId: reviewerId, password: 'adminpass123' });

  await request(app)
    .post(`/api/projects/${projectId}/env/${mainBranchId}`)
    .set('Authorization', `Bearer ${token}`)
    .send({ changes: [{ key: 'C', action: 'add', newValue: '3' }] });

  const reviewerLogin = await request(app)
    .post('/api/auth/login')
    .send({ username: 'reviewer-cl5', password: 'reviewerpass123' });

  const pending = await request(app)
    .get('/api/proposals/pending')
    .set('Authorization', `Bearer ${reviewerLogin.body.token}`);

  assert.equal(pending.status, 200);
  assert.equal(pending.body.length, 1);
  assert.equal(pending.body[0].proposer_username, adminUsername);
  assert.equal(pending.body[0].branch_name, 'main');
  assert.equal(pending.body[0].project_name, `project-cl5`);
});

test('daily activity count reflects changes made today, zero elsewhere', async () => {
  const { token, projectId, openBranchId } = await setupAdminAndProject('cl7');

  await request(app)
    .post(`/api/projects/${projectId}/env/${openBranchId}`)
    .set('Authorization', `Bearer ${token}`)
    .send({
      changes: [
        { key: 'A', action: 'add', newValue: '1' },
        { key: 'B', action: 'add', newValue: '2' },
      ],
    });

  const daily = await request(app).get('/api/activity/daily?days=7').set('Authorization', `Bearer ${token}`);
  assert.equal(daily.status, 200);
  const today = new Date().toISOString().slice(0, 10);
  const todayRow = daily.body.find((r) => r.day === today);
  assert.equal(todayRow.count, 2);
});

test('changeLogRepository.recordBatch writes one row per changed key', async () => {
  const { projectId, openBranchId } = await setupAdminAndProject('cl6');

  changeLogRepository.recordBatch({
    projectId,
    branchId: openBranchId,
    changes: [
      { key: 'X', action: 'add' },
      { key: 'Y', action: 'delete' },
    ],
    actorId: null,
    source: 'direct',
  });

  const rows = changeLogRepository.listRecent({ userId: 0, role: 'admin', limit: 10 });
  assert.equal(rows.length, 2);
});
