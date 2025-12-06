import { z } from "zod";

export default async function upperWindSecondaryRoutes(fastify) {

  // 🟩 Schema ตรวจข้อมูลจากฟอร์ม upload
  const uploadSchema = z.object({
    date: z.string(),
    category: z.string(),   // เช่น “LOW_LEVEL” / “SIGWX” / “TEMP WIND”
    time: z.string()
  });

  // ==================================================
  //  POST: อัปโหลดภาพแผนที่ลมชั้นรอง
  // ==================================================
  fastify.post("/map/upper-wind-secondary/upload", async (req, reply) => {
    try {

      const parts = req.parts();     // part readers
      let fields = {};
      let filePart = null;

      // อ่านทุก field จาก multipart/form-data
      for await (const part of parts) {
        if (part.type === "file") {
          filePart = part;
        } else {
          fields[part.fieldname] = part.value;
        }
      }

      // ตรวจ Field (date, category, time)
      const { date, category, time } = uploadSchema.parse(fields);

      // ตรวจว่า user ส่งไฟล์มาหรือไม่
      if (!filePart) {
        return reply.badRequest("ต้องอัปโหลดไฟล์ภาพอย่างน้อยหนึ่งไฟล์");
      }

      // อ่านข้อมูลไฟล์เป็น buffer
      const fileBuffer = await filePart.toBuffer();
      const fileName  = filePart.filename;
      const fileType  = filePart.mimetype;

      // จำกัดขนาดไฟล์ (ไม่เกิน 5MB)
      if (fileBuffer.length > 5 * 1024 * 1024) {
        return reply.badRequest("ไฟล์ต้องมีขนาดไม่เกิน 5MB");
      }

      // แปลง date + time → timestamp ISO
      const issued_at = new Date(`${date} ${time}:00Z`).toISOString();

      // INSERT ลง table กลาง weather_maps
      const result = await fastify.pg.query(
        `INSERT INTO aviation.weather_maps 
         (map_type, issued_at, date_only, time_only, file_name, file_type, file_data, created_by, category)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
         RETURNING id`,
        [
          "UPPER_WIND_SECONDARY",
          issued_at,
          date,
          time,
          fileName,
          fileType,
          fileBuffer,
          req.user.id,
          category
        ]
      );

      return reply.send({
        status: "ok",
        id: result.rows[0].id,
        message: "อัปโหลดแผนที่ลมชั้นบรรยากาศชั้นรองสำเร็จ!"
      });

    } catch (err) {
      console.error(err);
      return reply.internalServerError(err.message);
    }
  });

  // ==================================================
  //  GET: เรียกแผนที่ล่าสุด (ตาม category)
  // ==================================================
  fastify.get("/map/upper-wind-secondary/latest", async (req, reply) => {
    const { category } = req.query;

    const result = await fastify.pg.query(
      `SELECT file_type, file_data 
       FROM aviation.weather_maps 
       WHERE map_type='UPPER_WIND_SECONDARY'
         AND category=$1
       ORDER BY issued_at DESC 
       LIMIT 1`,
      [category]
    );

    if (result.rowCount === 0) {
      return reply.notFound("ไม่พบข้อมูลสำหรับหมวดนี้");
    }

    const row = result.rows[0];

    reply.header("Content-Type", row.file_type);
    reply.send(row.file_data);
  });

}
