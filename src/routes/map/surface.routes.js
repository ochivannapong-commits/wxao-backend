import { z } from "zod";
import { readFile } from "fs/promises";

export default async function surfaceMapRoutes(fastify) {

  // 🟩 1) สร้าง schema validate สำหรับข้อมูลที่ไม่ใช่ไฟล์
  const uploadSchema = z.object({
    date: z.string(),      // เช่น "2025-11-29"
    time: z.string(),      // เช่น "00.00"
  });

  // 🟩 2) Route อัปโหลดภาพแผนที่อากาศผิวพื้น
  fastify.post("/map/surface/upload", async (req, reply) => {
    try {
      // 2.1 อ่านข้อมูลแบบ multipart
      const parts = req.parts();    // ใช้ async iterable
      const fields = {};
      let filePart = null;

      for await (const part of parts) {
        if (part.type === "file") {
          filePart = part;
        } else {
          fields[part.fieldname] = part.value;
        }
      }

      // 2.2 Validate fields ด้วย Zod
      const { date, time } = uploadSchema.parse(fields);

      if (!filePart) {
        return reply.badRequest("ต้องอัปโหลดไฟล์ภาพ 1 ไฟล์");
      }

      // 2.3 อ่านข้อมูลไฟล์เข้าหน่วยความจำ
      const fileBuffer = await filePart.toBuffer();
      const fileName = filePart.filename;
      const fileType = filePart.mimetype;

      // จำกัดไฟล์ 5MB
      if (fileBuffer.length > 5 * 1024 * 1024) {
        return reply.badRequest("ไฟล์เกิน 5 MB");
      }

      // 2.4 แปลง date+time → issued_at (TIMESTAMP)
      const issued_at = new Date(`${date} ${time}:00Z`).toISOString();

      // 2.5 Insert ลง database
      const result = await fastify.pg.query(
        `INSERT INTO aviation.weather_maps
         (map_type, issued_at, date_only, time_only, file_name, file_type, file_data, created_by)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         RETURNING id`,
        [
          "SURFACE",      // map_type fix
          issued_at,
          date,
          time,
          fileName,
          fileType,
          fileBuffer,
          req.user.id     // ผู้สร้าง
        ]
      );

      return reply.send({
        status: "ok",
        id: result.rows[0].id,
        message: "อัปโหลดแผนที่อากาศผิวพื้นสำเร็จ!"
      });

    } catch (err) {
      console.error(err);
      return reply.internalServerError(err.message);
    }
  });


  // 🟩 3) Route โหลดภาพแผนที่ล่าสุด
  fastify.get("/map/surface/latest", async (req, reply) => {
    const result = await fastify.pg.query(
      `SELECT id, file_type, file_data
       FROM aviation.weather_maps
       WHERE map_type='SURFACE'
       ORDER BY issued_at DESC
       LIMIT 1`
    );

    if (result.rowCount === 0) {
      return reply.notFound("ยังไม่มีข้อมูลแผนที่อากาศผิวพื้น");
    }

    const row = result.rows[0];
    reply.header("Content-Type", row.file_type);
    reply.send(row.file_data);
  });

}
