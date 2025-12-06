import fp from 'fastify-plugin'
import cookie from '@fastify/cookie'

export default fp(async function (fastify) {
  // สมัคร cookie plugin ก่อน
  fastify.register(cookie, {
    secret: process.env.COOKIE_SECRET || 'supersecretcookie',
    hook: 'onRequest'
  })

  // สมัคร JWT plugin
  fastify.register(import('@fastify/jwt'), {
    secret: process.env.JWT_ACCESS_SECRET,
    cookie: {
      cookieName: 'access_token',   // ชื่อ cookie
      signed: false
    },
    sign: {
      expiresIn: process.env.JWT_ACCESS_TTL || '30m'
    }
  })

  // verify จาก cookie แทน header
  fastify.decorate('verifyAccess', async function (request, reply) {
    try {
      await request.jwtVerify({ onlyCookie: true })
    } catch (err) {
      return reply.code(401).send({ error: 'Unauthorized' })
    }
  })
})
