import { z } from 'zod'
import { buildDataRoutes } from './_factory.js'

export default async function severeWarningRoutes (fastify) {

  const validPeriodSchema = z.object({
    from: z.string().datetime(),
    to: z.string().datetime()
  })

  const createSchema = z.object({
    station_id: z.number(),
    issued_at: z.string().datetime(),

    payload: z.object({
      warning_type: z.enum(["KSO3", "KSO4", "KSO9"]),

      // ข้อความกำหนดประเภทแต่ละชนิด (criteria & description)
      criteria: z.array(z.string()).optional(),
      description: z.array(z.string()).optional(),

      issue_no: z.string(),

      valid_period: validPeriodSchema,

      forecaster: z.string().optional(),
      note: z.string().optional()
    }),

    body_text: z.string().optional()
  })

  buildDataRoutes(fastify, {
    basePath: '/data/severe-weather-warning',
    type: 'SEVERE_WEATHER_WARNING',
    createSchema
  })
}
