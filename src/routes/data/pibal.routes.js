import { z } from 'zod'
import { buildDataRoutes } from './_factory.js'

export default async function pibalRoutes (fastify) {

  const codedRowSchema = z.object({
    col1: z.string().nullable().optional(),
    col2: z.string().nullable().optional(),
    col3: z.string().nullable().optional(),
    col4: z.string().nullable().optional(),
    col5: z.string().nullable().optional()
  })

  const balloonSchema = z.object({
    type_and_weight: z.string().optional()
  })

  const createSchema = z.object({
    station_id: z.number(),
    issued_at: z.string().datetime(),   // เวลารายงานจริง

    payload: z.object({
      station: z.string(),
      datetime_utc: z.string().datetime(),

      orientation_deg: z.string().optional(),
      ascension_no: z.number().optional(),

      balloon: balloonSchema.optional(),

      ppaa: z.array(codedRowSchema).optional(),
      ppbb: z.array(codedRowSchema).optional(),

      computer: z.string().optional(),
      verifier: z.string().optional(),

      termination_reason: z.enum([
        "LOST IN CLOUDS",
        "LOST IN HAZE",
        "BALLOON WAS BLINDNESS BY SUNLIGHT",
        "LOST IN BUILDING",
        "BALLOON BROKEN",
        "QUIT",
        "OTHER"
      ]).optional()
    }),

    body_text: z.string().optional()
  })

  buildDataRoutes(fastify, {
    basePath: '/data/pibal',
    type: 'PIBAL',
    createSchema
  })
}
