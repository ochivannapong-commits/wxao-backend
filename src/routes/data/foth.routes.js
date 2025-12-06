import { z } from 'zod'
import { buildDataRoutes } from './_factory.js'

export default async function fothRoutes (fastify) {

  const validPeriodSchema = z.object({
    from: z.string().datetime(),
    to: z.string().datetime()
  })

  const partOneSchema = z.object({
    synoptic_time: z.string().datetime(),
    synoptic_text: z.string().optional()
  })

  const partTwoSchema = z.object({
    area_n: z.string().optional(),
    area_e: z.string().optional(),
    area_m: z.string().optional(),
    area_d: z.string().optional()
  })

  const windTempProfileSchema = z.object({
    altitude: z.string(),              // such as "2M", "5M", ...
    area_nc: z.string().optional(),
    area_ec: z.string().optional(),
    area_mc: z.string().optional(),
    area_dc: z.string().optional()
  })

  const sewTLogPSchema = z.object({
    airport: z.string(),
    FA: z.string().optional(),
    TROP: z.string().optional(),
    LCL: z.string().optional(),
    CCL: z.string().optional(),
    LFC: z.string().optional(),
    LI: z.string().optional(),
    CA: z.string().optional(),
    MAX_T: z.string().optional(),
    MIN_T: z.string().optional(),
    RH_5000FT: z.string().optional(),
    RH_10000FT: z.string().optional(),
    RH_20000FT: z.string().optional(),
    K_VALUE: z.string().optional(),
    TW: z.string().optional(),
    TS: z.string().optional(),
    RADIATION: z.string().optional(),
    SUBSIDENCE: z.string().optional()
  })

  const donmuangSchema = z.object({
    sunrise_lst: z.string().optional(),
    sunset_lst: z.string().optional(),
    period_lst: z.array(z.object({
      period: z.string(),
      value: z.string().optional()
    })).optional(),
    runway_temp_c: z.string().optional()
  })

  const createSchema = z.object({
    station_id: z.number(),
    issued_at: z.string().datetime(),

    payload: z.object({
      foth_no: z.string(),
      station: z.string(),

      valid_period: validPeriodSchema,

      part_one: partOneSchema.optional(),
      part_two: partTwoSchema.optional(),

      wind_temp_profile: z.array(windTempProfileSchema).optional(),

      sew_t_log_p: z.array(sewTLogPSchema).optional(),

      donmuang: donmuangSchema.optional()
    }),

    body_text: z.string().optional()
  })

  buildDataRoutes(fastify, {
    basePath: '/data/foth',
    type: 'FOTH',
    createSchema
  })
}
