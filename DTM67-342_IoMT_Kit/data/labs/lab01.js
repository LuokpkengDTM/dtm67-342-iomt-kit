/*
 * DTM67-342 IoMT Offline Exam Kit — Lab 1 Metadata
 */
(function () {
  'use strict';
  if (!window.IOMT_KIT || !window.IOMT_KIT.registerLab) return;

  window.IOMT_KIT.registerLab({
    id: 1,
    code: 'Lab 1',
    folderName: 'DTM67-342_Lab1_IoMT',
    title: 'Lab 1: Introduction to NodeMCU and Serial Communication for IoMT',
    shortTitle: 'NodeMCU & DHT11 Serial',
    category: 'Foundations & Serial',
    status: 'completed',
    board: 'NodeMCU 1.0 (ESP-12E Module)',
    baudRate: 115200,
    summary: 'ทำความรู้จักบอร์ด NodeMCU ESP8266, โครงสร้าง setup()/loop(), ไฟ LED_BUILTIN (Active-LOW), การสื่อสาร Serial Monitor / Serial Plotter ที่ 115200 baud และการอ่านอุณหภูมิ-ความชื้นจาก DHT11 พร้อมตรวจจับค่าผิดพลาดด้วย isnan()',
    pinsUsed: [
      { pin: 'LED_BUILTIN', gpio: 'GPIO2 (D4)', role: 'Onboard Blink LED (Active-LOW)', device: 'ESP-12E Built-in LED', color: '#2563eb' },
      { pin: 'D5', gpio: 'GPIO14', role: 'Single-Wire DATA', device: 'DHT11 Sensor Module', color: '#f97316' },
      { pin: '3V3', gpio: 'POWER', role: '3.3V Supply (L+)', device: 'DHT11 VCC', color: '#dc2626' },
      { pin: 'GND', gpio: 'GROUND', role: 'Common Ground (L-)', device: 'DHT11 GND', color: '#1e293b' }
    ],
    libraries: [
      { name: 'DHT sensor library', header: 'DHT.h', author: 'Adafruit', required: true },
      { name: 'Adafruit Unified Sensor', header: 'Adafruit_Sensor.h', author: 'Adafruit (Dependency)', required: true }
    ],
    serialCommands: [
      { cmd: 'Monitor 115200', desc: 'Lab 1.1: ดู Count & Uptime_ms ทุก 2 วินาที', response: 'Count=1 Uptime ms=2300' },
      { cmd: 'Monitor 115200', desc: 'Lab 1.2: ดู Temp & RH พร้อมตรวจ isnan()', response: 'Time_ms=2000 Temp C=23.2 RH_pct=45.2' },
      { cmd: 'Plotter 115200', desc: 'Lab 1.3: วาดกราฟ 2 เส้น (ต้องปิด Serial Monitor ก่อน)', response: 'Temp_C:25.8\\tHumidity_pct:40.8' }
    ],
    formulas: [
      {
        title: 'เวลาสะสม Lab 1.1 (Uptime Formula)',
        formula: 'Uptime_ms ≈ 300 + (Count × 2000) ms',
        note: 'delay(300) ใน setup() + ไฟติด 250 ms + ไฟดับ 1750 ms = 2000 ms ต่อรอบ (Count=5 ได้ ~10,300 ms)'
      },
      {
        title: 'ลอจิก LED_BUILTIN บน ESP8266',
        formula: 'LOW = ติด (ON) | HIGH = ดับ (OFF)',
        note: 'เป็นแบบ Active-LOW เพราะขั้ว Cathode ของ LED บนโมดูล ESP-12E ต่อเข้า GPIO2 (D4)'
      }
    ],
    troubleshooting: [
      {
        symptom: 'ไม่พบ COM Port ใน Arduino IDE',
        cause: 'ใช้สายชาร์จมือถือที่ไม่มีสาย Data หรือยังไม่ได้ลงไดรเวอร์ชิป USB-to-Serial',
        fix: 'เปลี่ยนเป็นสาย USB Data และติดตั้งไดรเวอร์ CH340 (บอร์ด LoLin) หรือ CP2102 (บอร์ด Amica) แล้วเช็กใน Device Manager'
      },
      {
        symptom: 'Serial Monitor ขึ้นตัวอักษรเพี้ยน/ภาษาต่างดาว',
        cause: 'Baud Rate ใน Serial Monitor ไม่ตรงกับ Serial.begin(115200) (UART ไม่มีสาย Clock แยก)',
        fix: 'ตั้งมุมขวาล่างของ Serial Monitor เป็น 115200 baud แล้วกดปุ่ม RST บนบอร์ด 1 ครั้ง'
      },
      {
        symptom: 'ขึ้น ERROR: DHT11 read failed; check wiring.',
        cause: 'เสียบขา DATA/VCC/GND สลับลำดับ, สาย D5 หลวม, ตั้ง DHT_TYPE ผิด หรืออ่านถี่กว่า 2000 ms',
        fix: 'ถอด USB ก่อน! ตรวจป้ายสกรีนบนบอร์ด DHT11 จริง (DATA-VCC-GND หรือ VCC-DATA-GND), เช็กขา D5 แน่น และเว้นระยะอ่าน >= 2000 ms'
      },
      {
        symptom: 'Serial Plotter เปิดไม่ได้หรือกราฟไม่ขึ้น',
        cause: 'เปิด Serial Monitor ชนพอร์ตอยู่ หรือมีข้อความที่ไม่ใช่รูปแบบ Label:Value ปนในเอาต์พุต',
        fix: 'ปิด Serial Monitor ก่อนเปิด Tools -> Serial Plotter (115200 baud) และพิมพ์เฉพาะ Temp_C:xx\\tHumidity_pct:yy'
      }
    ],
    examTips: [
      'DHT11 วัดได้เฉพาะอากาศรอบตัว ความคลาดเคลื่อน ±2°C ห้ามใช้แทนเทอร์โมมิเตอร์วัดไข้ผู้ป่วย (ทางการแพทย์ต้องการ ±0.1–0.2°C และมาตรฐาน ISO 80601-2-56)',
      'ต้องตรวจ isnan(t) || isnan(h) เสมอ หากอ่านพลาดให้ return ข้ามรอบ ห้ามแทนด้วยเลข 0 เพราะจะทำให้ตีความผิดว่าอุณหภูมิ 0°C',
      'ความชื้น DHT11 พุ่งขึ้นเร็วตอนเป่าลมหายใจ แต่ลงช้า (Recovery Lag) เพราะแผ่น Resistive Polymer คายไอน้ำช้า',
      'วาง DHT11 ที่แถว e10–e12 และต่อ DATA เข้า D5 เป็นตำแหน่งมาตรฐานเดียวกับ Lab 5'
    ],
    paths: {
      guide3d: '../DTM67-342_Lab1_IoMT/Lab1_3D_Wiring_Guide.html',
      referenceMd: '../DTM67-342_Lab1_IoMT/Lab1_Reference_Guide.md'
    },
    networkConfig: null
  });
})();
