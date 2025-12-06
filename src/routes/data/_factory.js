// src/routes/data/_factory.js
import { z } from 'zod'
import { pool } from '../../db/pool.js'
import { requirePermissions } from '../../auth/rbac.js'

/**
 * buildDataRoutes(app, { basePath, type, createSchema })
 * - basePath: '/data/metar'
 * - type: 'METAR'
 * - createSchema: zod schema เฉพาะชนิด (อย่างน้อยต้องมี issued_at, station_id)
 */
export function buildDataRoutes (fastify, { basePath, type, createSchema }) {
  // List (filter by station, time range)
  fastify.get(`${basePath}`, {
    preHandler: [fastify.verifyAccess, requirePermissions('data:read')]
  }, async (req, reply) => {
    const { station_id, from, to, limit = 50, offset = 0 } = req.query
    const rows = await pool.query(`
      SELECT id, type, station_id, title, body_text, payload, issued_at, valid_from, valid_to, severity, created_by, created_at, updated_at
      FROM aviation.bulletins
      WHERE type = $1
        AND ($2::int IS NULL OR station_id = $2::int)
        AND ($3::timestamptz IS NULL OR issued_at >= $3::timestamptz)
        AND ($4::timestamptz IS NULL OR issued_at <= $4::timestamptz)
      ORDER BY issued_at DESC
      LIMIT $5 OFFSET $6
    `, [type, station_id ?? null, from ?? null, to ?? null, limit, offset])
    return reply.send(rows.rows)
  })

  // Get by ID
  fastify.get(`${basePath}/:id`, {
    preHandler: [fastify.verifyAccess, requirePermissions('data:read')]
  }, async (req, reply) => {
    const { id } = req.params
    const { rows } = await pool.query(`
      SELECT *
      FROM aviation.bulletins
      WHERE id = $1 AND type = $2
    `, [id, type])
    if (!rows[0]) return reply.code(404).send({ error: 'Not found' })
    return reply.send(rows[0])
  })

  // Create
  fastify.post(`${basePath}`, {
    preHandler: [fastify.verifyAccess, requirePermissions('data:write')]
  }, async (req, reply) => {
    const input = createSchema.parse(req.body)

    // ตรวจว่าสถานีมีจริง/active
    if (input.station_id) {
      const ok = await pool.query(`SELECT 1 FROM aviation.stations WHERE id=$1 AND is_active=true`, [input.station_id])
      if (ok.rowCount === 0) return reply.code(400).send({ error: 'Invalid station_id' })
    }

    const { rows } = await pool.query(`
      INSERT INTO aviation.bulletins
      (type, station_id, title, body_text, payload, issued_at, valid_from, valid_to, severity, created_by)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
      RETURNING id, type, station_id, issued_at
    `, [
      type,
      input.station_id ?? null,
      input.title ?? null,
      input.body_text ?? null,
      input.payload ?? null,
      input.issued_at,
      input.valid_from ?? null,
      input.valid_to ?? null,
      input.severity ?? null,
      req.user?.id ?? null
    ])

    return reply.code(201).send({ message: 'Created', record: rows[0] })
  })

  // (Optional) Update / Delete — เผื่ออนาคต
  fastify.patch(`${basePath}/:id`, {
    preHandler: [fastify.verifyAccess, requirePermissions('data:write')]
  }, async (req, reply) => {
    const { id } = req.params
    const patchSchema = z.object({
      title: z.string().optional(),
      body_text: z.string().optional(),
      payload: z.any().optional(),
      valid_from: z.string().datetime().optional(),
      valid_to: z.string().datetime().optional(),
      severity: z.string().optional()
    })
    const data = patchSchema.parse(req.body)
    const { rows } = await pool.query(`
      UPDATE aviation.bulletins
      SET
        title = COALESCE($1, title),
        body_text = COALESCE($2, body_text),
        payload = COALESCE($3, payload),
        valid_from = COALESCE($4::timestamptz, valid_from),
        valid_to = COALESCE($5::timestamptz, valid_to),
        severity = COALESCE($6, severity),
        updated_at = now()
      WHERE id = $7 AND type = $8
      RETURNING id
    `, [data.title ?? null, data.body_text ?? null, data.payload ?? null, data.valid_from ?? null, data.valid_to ?? null, data.severity ?? null, id, type])
    if (!rows[0]) return reply.code(404).send({ error: 'Not found' })
    return reply.send({ message: 'Updated', id: rows[0].id })
  })

  fastify.delete(`${basePath}/:id`, {
    preHandler: [fastify.verifyAccess, requirePermissions('data:delete')]
  }, async (req, reply) => {
    const { id } = req.params
    const r = await pool.query(`DELETE FROM aviation.bulletins WHERE id=$1 AND type=$2`, [id, type])
    if (r.rowCount === 0) return reply.code(404).send({ error: 'Not found' })
    return reply.send({ message: 'Deleted' })
  })
}
