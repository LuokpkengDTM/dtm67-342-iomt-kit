/*
 * DTM67-342 IoMT Offline Exam Kit — Lab 5 Metadata
 */
(function () {
  'use strict';
  if (!window.IOMT_KIT || !window.IOMT_KIT.registerLab) return;

  window.IOMT_KIT.registerLab({
    id: 5,
    code: 'Lab 5',
    folderName: 'DTM67-342_Lab5_IoMT',
    title: 'Lab 5: Environmental Monitoring and Alert System for IoMT',
    shortTitle: 'Env Alert & Hysteresis',
    category: 'Monitoring & Alert FSM',
    status: 'completed',
    board: 'NodeMCU 1.0 (ESP-12E Module)',
    baudRate: 115200,
    summary: 'ระบบเฝ้าระวังอุณหภูมิ-ความชื้นครบวงจรสำหรับห้องเก็บเวชภัณฑ์ รวม DHT11 + OLED SSD1306 + LED แดง/เขียว + Active Buzzer พร้อมกลไก Hysteresis ป้องกัน Alarm Chattering, แยกสถานะ SENSOR_ERROR อย่างปลอดภัย และชุดคำสั่งจำลอง Test Cases ผ่าน Serial',
    pinsUsed: [
      { pin: 'D5', gpio: 'GPIO14', role: 'DHT11 DATA', device: 'DHT11 Sensor (e10–e12)', color: '#f97316' },
      { pin: 'D2', gpio: 'GPIO4', role: 'I2C SDA', device: 'OLED SSD1306 (0x3C/0x3D)', color: '#2563eb' },
      { pin: 'D1', gpio: 'GPIO5', role: 'I2C SCL', device: 'OLED SSD1306 (0x3C/0x3D)', color: '#16a34a' },
      { pin: 'D6', gpio: 'GPIO12', role: 'Red LED (+ 330 Ω)', device: 'ALERT ค้าง / SENSOR_ERROR กะพริบ 400ms', color: '#dc2626' },
      { pin: 'D7', gpio: 'GPIO13', role: 'Green LED (+ 330 Ω)', device: 'NORMAL ติดค้าง', color: '#10b981' },
      { pin: 'D0', gpio: 'GPIO16', role: 'Active Buzzer', device: 'ดัง 150ms ทุก 2000ms ตอน ALERT (เงียบตอน ERROR)', color: '#0284c7' }
    ],
    libraries: [
      { name: 'DHT sensor library', header: 'DHT.h', author: 'Adafruit', required: true },
      { name: 'Adafruit Unified Sensor', header: 'Adafruit_Sensor.h', author: 'Adafruit (Dependency)', required: true },
      { name: 'Adafruit SSD1306', header: 'Adafruit_SSD1306.h', author: 'Adafruit', required: true },
      { name: 'Adafruit GFX Library', header: 'Adafruit_GFX.h', author: 'Adafruit', required: true }
    ],
    serialCommands: [
      { cmd: 'S', desc: 'Lab 5.3: สลับกลับไปอ่านค่าจากเซนเซอร์ DHT11 จริง (LIVE SENSOR)', response: 'Mode = SENSOR' },
      { cmd: 'N', desc: 'Lab 5.3: จำลองสภาวะปกติ (T=26.0°C, RH=55%)', response: 'Status = NORMAL' },
      { cmd: 'T', desc: 'Lab 5.3: จำลองอุณหภูมิเกินเกณฑ์ (T=32.0°C ≥ T_ON 30°C)', response: 'Status = TEMP_ALERT' },
      { cmd: 'H', desc: 'Lab 5.3: จำลองความชื้นเกินเกณฑ์ (RH=75% ≥ H_ON 70%)', response: 'Status = HUMID_ALERT' },
      { cmd: 'E', desc: 'Lab 5.3: จำลองโซน Hysteresis Deadband (T=29.5°C, RH=68%) — คงสถานะเตือนเดิม!', response: 'ยังคง TEMP_ALERT / HUMID_ALERT' },
      { cmd: 'C', desc: 'Lab 5.3: จำลองค่ากลับสู่ปลอดภัย (T=28.0°C ≤ T_OFF, RH=60% ≤ H_OFF)', response: 'Status = NORMAL' },
      { cmd: 'F', desc: 'Lab 5.3: จำลองเซนเซอร์ล้มเหลว (t=NAN, h=NAN)', response: 'Status = SENSOR_ERROR (LED แดงกะพริบ 400ms, Buzzer เงียบ)' }
    ],
    formulas: [
      {
        title: 'เกณฑ์ Hysteresis (Dual Threshold / Deadband — Lab 5.3)',
        formula: 'T_ON = 30.0°C / T_OFF = 29.0°C  |  H_ON = 70.0% / H_OFF = 65.0%',
        note: 'ช่วง Deadband (29.0–30.0°C และ 65–70%) ช่วยป้องกัน Alarm Chattering (ไฟ/เสียงสลับเปิด-ปิดถี่ ๆ รอบเกณฑ์)'
      },
      {
        title: '5 สถานะระบบ (5-State FSM) และเอาต์พุต',
        formula: 'NORMAL (เขียว) | TEMP_ALERT / HUMID_ALERT / BOTH_ALERT (แดงค้าง + Buzzer 150ms/2s) | SENSOR_ERROR (แดงกะพริบ 400ms + Buzzer เงียบ)',
        note: 'ช่วง 2.5 วินาทีแรกหลังจ่ายไฟ Lab 5.2 จะขึ้น DATA UNAVAILABLE ชั่วคราวก่อนอ่านรอบแรก (อาการปกติ)'
      }
    ],
    troubleshooting: [
      {
        symptom: 'ขึ้น SENSOR ERROR / DATA UNAVAILABLE ตลอดเวลา',
        cause: 'สาย DATA ที่ D5 หลุด, สลับขา VCC/GND บน DHT11 หรือยังไม่ได้ติดตั้ง DHT sensor library',
        fix: 'ถอด USB เช็กฉลากบนบอร์ด DHT11 จริง, เช็ก D5 แน่น, รออย่างน้อย 2.5–5 วินาทีหลังรีเซ็ต และทดสอบส่งคำสั่ง N/T/F ใน Lab 5.3'
      },
      {
        symptom: 'Active Buzzer ดังสลับด้าน (ดังตอน NORMAL เงียบตอน ALERT)',
        cause: 'ใช้โมดูล Buzzer แบบ 3 ขาที่เป็น Active-LOW แทน Active Buzzer 2 ขาแบบ Active-HIGH',
        fix: 'ตั้งค่า #define BUZZER_ACTIVE_LOW 1 (หรือสลับ HIGH/LOW ที่คำสั่ง digitalWrite(BUZZER_PIN, ...))'
      },
      {
        symptom: 'ส่งคำสั่ง N / T / H / E / C / F แล้วหน้าจอไม่เปลี่ยน',
        cause: 'Baud Rate ไม่ใช่ 115200 หรือพิมพ์ในช่อง Serial ผิดหน้าต่าง/ไม่ได้กด Enter',
        fix: 'ตั้ง Serial Monitor เป็น 115200 baud แล้วส่งตัวอักษรทีละตัวพร้อมกด Enter'
      }
    ],
    examTips: [
      'โจทย์ยอดฮิต: ถ้า T=29°C และ RH=75% จะได้ HUMID_ALERT เพราะ T < 30.0 (false) แต่ RH >= 70.0 (true)',
      'ลำดับทดสอบ Hysteresis: N → T (32°C) → E (29.5°C ยังเตือนอยู่!) → C (28°C จึงหายเตือน) และ N → H (75%) → E (68% ยังเตือน!) → C (60% หายเตือน)',
      'เหตุผลที่ไม่ควรอ่าน DHT11 ถี่เกินไป: 1) พิกัดฮาร์ดแวร์ ~1 Hz (แนะนำ 2–2.5s), 2) ความร้อนสะสม Self-Heating, 3) Single-wire timing บล็อก CPU',
      'เมื่อเซนเซอร์เสียต้องแยกเป็น SENSOR_ERROR (Fail-Safe) ห้ามค้างค่าเก่าหรือขึ้น NORMAL และหยุด Buzzer เพื่อลด Alarm Fatigue',
      'ระบบเก็บเวชภัณฑ์จริง (GxP / FDA 21 CFR Part 11) ต้องมี: เซนเซอร์เกรดแพทย์ (SHT31/PT100 + ใบสอบเทียบ), UPS, TLS/RBAC, และ Audit Trail + NTP Timestamp'
    ],
    paths: {
      guide3d: '../DTM67-342_Lab5_IoMT/Lab5_3D_Wiring_Guide.html',
      referenceMd: '../DTM67-342_Lab5_IoMT/Lab5_Reference_Guide.md'
    },
    networkConfig: null
  });
})();
