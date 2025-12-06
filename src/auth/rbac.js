import { pool } from '../db/pool.js'

// preHandler สำหรับตรวจ permission ก่อนเข้าหน้าใด ๆ
export function requirePermissions(...requiredPerms) {
  return async function (request, reply) {
    const userId = request.user?.id
    if (!userId) {
      return reply.code(401).send({ error: 'Unauthorized' })
    }

    // 🔹 ดึงสิทธิ์จากทั้ง role_permissions และ group_permissions
    const { rows } = await pool.query(`
      SELECT p.code
      FROM aviation.permissions p
      WHERE p.id IN (
        SELECT rp.permission_id
        FROM aviation.user_roles ur
        JOIN aviation.role_permissions rp ON ur.role_id = rp.role_id
        WHERE ur.user_id = $1
        UNION
        SELECT gp.permission_id
        FROM aviation.users u
        JOIN aviation.group_permissions gp ON u.group_id = gp.group_id
        WHERE u.id = $1
      )
    `, [userId])

    const userPerms = new Set(rows.map(r => r.code))
    const hasAll = requiredPerms.every(p => userPerms.has(p))

    if (!hasAll) {
      return reply.code(403).send({ error: 'Forbidden', requiredPerms })
    }
  }
}
