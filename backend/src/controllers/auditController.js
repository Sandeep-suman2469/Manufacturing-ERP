import AuditLog from '../models/AuditLog.js';

export async function getAuditLogs(req, res) {
  const { user_id, action, limit } = req.query;
  const filter = {};

  if (user_id) filter.user_id = user_id;
  if (action) filter.action = { $regex: action, $options: 'i' };

  const maxLimit = Math.min(Number(limit) || 100, 500);
  const logs = await AuditLog.find(filter).sort({ createdAt: -1 }).limit(maxLimit);

  res.json({ success: true, count: logs.length, data: logs });
}
