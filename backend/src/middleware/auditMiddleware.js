import AuditLog from '../models/AuditLog.js';

export function logAuditAction(action, getDetails = null) {
  return (req, res, next) => {
    const originalJson = res.json;

    res.json = function (body) {
      if (res.statusCode >= 200 && res.statusCode < 300 && body && body.success !== false) {
        Promise.resolve().then(async () => {
          try {
            const userId = req.user ? req.user._id : null;
            const userName = req.user ? req.user.name : 'Anonymous/System';
            const ipAddress = req.ip || req.connection.remoteAddress || '127.0.0.1';
            
            let detailsStr = '';
            if (typeof getDetails === 'function') {
              detailsStr = getDetails(req, body);
            } else {
              detailsStr = `Method: ${req.method}, Path: ${req.originalUrl}, Params: ${JSON.stringify(req.params)}, Body: ${JSON.stringify(req.body)}`;
            }

            await AuditLog.create({ user_id: userId, user_name: userName, action, details: detailsStr, ip_address: ipAddress });
          } catch (err) {
            console.error('Audit log failed:', err.message);
          }
        });
      }
      return originalJson.call(this, body);
    };

    next();
  };
}

export async function createAuditLog(userId, userName, action, details, ipAddress = '127.0.0.1') {
  try {
    await AuditLog.create({
      user_id: userId,
      user_name: userName,
      action,
      details: typeof details === 'object' ? JSON.stringify(details) : details,
      ip_address: ipAddress
    });
  } catch (err) {
    console.error('Failed to create explicit audit log:', err.message);
  }
}
