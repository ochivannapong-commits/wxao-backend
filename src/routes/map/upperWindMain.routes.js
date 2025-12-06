import { z } from "zod";

export default async function upperWindMainRoutes(fastify) {

  // Schema สำหรับตรวจข้อมูลจากฟอร์ม upload
  const uploadSchema = z.object({
    date: z.string(),    // วันที่ (รูปแบบ YYYY-MM-DD)
    time: z.string(),    // เวลา เช่น "00.00"
    level: z.string()    // ระดับความสูง เช่น 850 / 700 / 500
  });

  // 🟩 POST /map/upper-wind-main/upload
  fastify.post("/map/upper-wind-main/upload", async (req, reply) => {
    try {
      const parts = req.parts();
      let fields = {};
      let filePart = null;

      // อ่านข้อมูลทุก field จาก multipart form
      for await (const part of parts) {
        if (part.type === "file") {
          filePart = part;
        } else {
          fields[part.fieldname] = part.value;
        }
      }

      // Validate fields
      const { date, time, level } = uploadSchema.parse(fields);

      if (!filePart) {
        return reply.badRequest("ต้องอัปโหลดไฟล์ภาพ");
      }

      // อ่านไฟล์เป็น buffer
      const fileBuffer = await filePart.toBuffer();
      const fileName = filePart.filename;
      const fileType = filePart.mimetype;

      // จำกัดไฟล์ < 5MB
      if (fileBuffer.length > 5 * 1024 * 1024) {
        return reply.badRequest("ไฟล์ต้องมีขนาดไม่เกิน 5MB");
      }

      // สร้าง timestamp เพื่อใช้เป็นเวลาอ้างอิง
      const issued_at = new Date(`${date} ${time}:00Z`).toISOString();

      // บันทึกลงฐานข้อมูล
      const result = await fastify.pg.query(
        `INSERT INTO aviation.weather_maps
         (map_type, issued_at, date_only, time_only, file_name, file_type, file_data, created_by, level)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
         RETURNING id`,
        [
          "UPPER_WIND_MAIN",
          issued_at,
          date,
          time,
          fileName,
          fileType,
          fileBuffer,
          req.user.id,
          level
        ]
      );

      return reply.send({
        status: "ok",
        id: result.rows[0].id,
        message: "อัปโหลดแผนที่ลมชั้นบนระดับหลักสำเร็จ!"
      });

    } catch (err) {
      console.log(err);
      return reply.internalServerError(err.message);
    }
  });



  // 🟦 GET /map/upper-wind-main/latest?level=850
  fastify.get("/map/upper-wind-main/latest", async (req, reply) => {
    const { level } = req.query;

    const result = await fastify.pg.query(
      `SELECT file_type, file_data
       FROM aviation.weather_maps
       WHERE map_type='UPPER_WIND_MAIN'
         AND level=$1
       ORDER BY issued_at DESC
       LIMIT 1`,
      [level]
    );

    if (result.rowCount === 0) {
      return reply.notFound("ยังไม่มีข้อมูลสำหรับระดับนี้");
    }

    const row = result.rows[0];

    reply.header("Content-Type", row.file_type);
    reply.send(row.file_data);
  });

}
