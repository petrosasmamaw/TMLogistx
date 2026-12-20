import db, { getStore } from '../db/connection.js';

function parseJsonField(value) {
  if (value == null) return null;
  if (typeof value === 'object') return value;
  try {
    return JSON.parse(value);
  } catch {
    return value;
  }
}

function enrichAuditRow(log, store) {
  const actor = log.user_id ? store.users.find((u) => u.id === log.user_id) : null;
  const project = log.project_id ? store.projects.find((p) => p.id === log.project_id) : null;
  return {
    id: log.id,
    user_id: log.user_id,
    action: log.action,
    entity_type: log.entity_type,
    entity_id: log.entity_id,
    project_id: log.project_id,
    old_values: parseJsonField(log.old_values),
    new_values: parseJsonField(log.new_values),
    ip_address: log.ip_address,
    created_at: log.created_at,
    actor_name: actor?.full_name || null,
    actor_email: actor?.email || null,
    project_name: project?.name || null
  };
}

/**
 * List audit log entries (newest first). System admin only.
 */
export async function listAuditLogs(req, res, next) {
  try {
    const store = getStore();
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 500, 1), 2000);
    const projectId = req.query.project_id || null;
    const actionFilter = req.query.action ? String(req.query.action).toUpperCase() : null;

    let rows = [];

    if (db.isLiveDb && db.isLiveDb()) {
      const params = [limit];
      let sql =
        'SELECT id, user_id, action, entity_type, entity_id, project_id, old_values, new_values, ip_address, created_at FROM audit_logs';
      const conditions = [];
      if (projectId) {
        conditions.push(`project_id = $${params.length + 1}`);
        params.push(projectId);
      }
      if (actionFilter) {
        conditions.push(`action = $${params.length + 1}`);
        params.push(actionFilter);
      }
      if (conditions.length) sql += ` WHERE ${conditions.join(' AND ')}`;
      sql += ` ORDER BY created_at DESC LIMIT $1`;
      const result = await db.query(sql, params);
      rows = result.rows || [];
    } else {
      rows = [...(store.audit_logs || [])];
      if (projectId) rows = rows.filter((l) => l.project_id === projectId);
      if (actionFilter) rows = rows.filter((l) => l.action === actionFilter);
      rows.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
      rows = rows.slice(0, limit);
    }

    const data = rows.map((row) => enrichAuditRow(row, store));
    res.json({ success: true, count: data.length, data });
  } catch (err) {
    next(err);
  }
}