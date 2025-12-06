import { z } from "zod";

export default async function pressureChangeRoutes(fastify) {

  // 🎯 1) Schema ตรวจ input
  const uploadSchema = z.object({
    date: z.string(),   // เช่น "2025-11-29"
    time: z.string()    // เช่น "00.00"
  });

  // =====================================================
  //  POST /map/pressure-change/upload
  //  สำหรับอัปโหลดแผนที่ความกดอากาศเปลี่ยนแปลง
  // =====================================================
  fastify.post("/map/pressure-change/upload", async (req, reply) => {
    try {

      const parts = req.parts();
      let fields = {};
      let filePart = null;

      // อ่าน fields ทั้งหมดจาก multipart/form-data
      for await (const part of parts) {
        if (part.type === "file") {
          filePart = part;
        } else {
          fields[part.fieldname] = part.value;
        }
      }

      // ตรวจความถูกต้องของข้อมูล (date & time)
      const { date, time } = uploadSchema.parse(fields);

      if (!filePart) {
        return reply.badRequest("ต้องแนบไฟล์ภาพเพื่ออัปโหลด");
      }

      // อ่านไฟล์เข้าหน่วยความจำ (buffer)
      const fileBuffer = await filePart.toBuffer();
      const fileName = filePart.filename;
      const fileType = filePart.mimetype;

      // จำกัดไฟล์ต้อง ≤ 5MB
      if (fileBuffer.length > 5 * 1024 * 1024) {
        return reply.badRequest("ไฟล์ต้องมีขนาดไม่เกิน 5 MB");
      }

      // สร้าง timestamp สำหรับ issued_at
      const issued_at = new Date(`${date} ${time}:00Z`).toISOString();

      // บันทึกลงฐานข้อมูล
      const result = await fastify.pg.query(
        `INSERT INTO aviation.weather_maps
         (map_type, issued_at, date_only, time_only, file_name, file_type, file_data, created_by)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
         RETURNING id`,
        [
          "PRESSURE_CHANGE",   // 👈 มาจาก Route ประเภทนี้
          issued_at,
          date,
          time,
          fileName,
          fileType,
          fileBuffer,
          req.user.id
        ]
      );

      return reply.send({
        status: "ok",
        id: result.rows[0].id,
        message: "อัปโหลดแผนที่ความกดอากาศเปลี่ยนแปลงสำเร็จ!"
      });

    } catch (err) {
      console.error(err);
      return reply.internalServerError(err.message);
    }
  });



  // =====================================================
  //  GET /map/pressure-change/latest
  //  สำหรับดึงรูปล่าสุดของประเภทนี้
  // =====================================================
  fastify.get("/map/pressure-change/latest", async (req, reply) => {

    const result = await fastify.pg.query(
      `SELECT file_type, file_data
       FROM aviation.weather_maps
       WHERE map_type='PRESSURE_CHANGE'
       ORDER BY issued_at DESC
       LIMIT 1`
    );

    if (result.rowCount === 0) {
      return reply.notFound("ยังไม่มีข้อมูลแผนที่ความกดอากาศเปลี่ยนแปลง");
    }

    const row = result.rows[0];

    reply.header("Content-Type", row.file_type);
    reply.send(row.file_data);
  });

}
