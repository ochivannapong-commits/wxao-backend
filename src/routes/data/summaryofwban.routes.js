import { z } from 'zod'
import { buildDataRoutes } from './_factory.js'

export default async function summaryWbanRoutes (fastify) {

  const synopticSchema = z.object({
    utc: z.string(),              // FIX
    lst: z.string(),              // FIX
    no: z.number().nullable(),
    precip_ins: z.number().nullable(),
    precip_mm: z.number().nullable()
  })

  const windSchema = z.object({
    speed_kt: z.number().nullable(),
    direction_true: z.number().nullable(),
    time_utc: z.string().nullable()
  })

  const remarkSchema = z.object({
    time_utc: z.string().nullable(),
    text: z.string().nullable()
  })

  const createSchema = z.object({
    station_id: z.number(),               
    issued_at: z.string().datetime(),     

    payload: z.object({
      station: z.string(),
      date: z.string(),    // YYYY-MM-DD

      synoptic: z.array(synopticSchema),

      temp_24hr: z.object({
        max: z.number().nullable(),
        min: z.number().nullable()
      }).optional(),

      precip_24hr: z.object({
        ins: z.number().nullable(),
        mm: z.number().nullable()
      }).optional(),

      wind: z.array(windSchema).optional(),

      remarks: z.array(remarkSchema).optional()
    }),

    body_text: z.string().optional()
  })

  buildDataRoutes(fastify, {
    basePath: '/data/summary-wban',
    type: 'SUMMARY_OF_WBAN',
    createSchema
  })
}
