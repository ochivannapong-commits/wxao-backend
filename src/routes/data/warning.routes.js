import { z } from 'zod'
import { buildDataRoutes } from './_factory.js'

export default async function warningRoutes (fastify) {

  const validPeriodSchema = z.object({
    from: z.string().datetime(),
    to: z.string().datetime()
  })

  const cloudCeilingSchema = z.object({
    height: z.number().optional(),
    unit: z.literal("ft").default("ft")
  })

  const visibilitySchema = z.object({
    distance: z.number().optional(),
    unit: z.literal("mile").default("mile")
  })

  const surfaceWindSchema = z.object({
    direction: z.number().min(0).max(360).optional(),
    speed: z.number().optional(),
    unit: z.literal("kt").default("kt")
  })

  const gustSchema = z.object({
    speed: z.number().optional(),
    unit: z.literal("kt").default("kt")
  })

  const createSchema = z.object({
    station_id: z.number(),
    issued_at: z.string().datetime(),  // เวลาออกประกาศหลัก

    payload: z.object({
      station: z.string(),

      issue_no: z.string(),       // ฉบับที่
      forecast_by: z.string(),    // ผู้พยากรณ์

      valid_period: validPeriodSchema, // from / to

      detail: z.string().optional(),  // รายละเอียดทั้งหมด

      cloud_ceiling: cloudCeilingSchema.optional(),
      visibility: visibilitySchema.optional(),
      surface_wind: surfaceWindSchema.optional(),
      gust: gustSchema.optional()
    }),

    body_text: z.string().optional()
  })

  buildDataRoutes(fastify, {
    basePath: '/data/warning',
    type: 'WARNING',
    createSchema
  })
}
