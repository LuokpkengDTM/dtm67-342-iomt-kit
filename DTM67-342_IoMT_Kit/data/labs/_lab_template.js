/*
 * DTM67-342 IoMT Offline Exam Kit — Template for Future Labs (Lab 6 – Lab 10)
 *
 * วิธีใช้งาน (5 นาทีเสร็จ):
 * 1. คัดลอกไฟล์นี้เป็น data/labs/lab06.js (หรือ lab07.js ... lab10.js)
 * 2. แก้ไข id, code, folderName, title, pinsUsed, libraries ฯลฯ ให้ตรงกับใบงานจริง
 * 3. วางไฟล์ .ino, LabX_Reference_Guide.md, PDF/DOCX และ LabX_3D_Wiring_Guide.html
 *    ไว้ในโฟลเดอร์ข้างเคียง d:\Aduino\DTM67-342_LabX_IoMT\
 * 4. รันคำสั่ง: powershell -ExecutionPolicy Bypass -File scripts\sync_kit.ps1
 *    สคริปต์จะสร้าง lab0X_bundle.js, ตรวจ Offline/Library Audit และอัปเดต index.html ให้อัตโนมัติ!
 */
(function () {
  'use strict';
  if (!window.IOMT_KIT || !window.IOMT_KIT.registerLab) return;

  /*
  window.IOMT_KIT.registerLab({
    id: 6,
    code: 'Lab 6',
    folderName: 'DTM67-342_Lab6_IoMT',
    title: 'Lab 6: Wi-Fi & IoMT Cloud / MQTT Telemetry (ตัวอย่าง)',
    shortTitle: 'Wi-Fi / MQTT',
    category: 'Networking & IoMT Cloud',
    status: 'completed',
    board: 'NodeMCU 1.0 (ESP-12E Module)',
    baudRate: 115200,
    summary: 'สรุปวัตถุประสงค์หลักและอุปกรณ์ของ Lab 6',
    pinsUsed: [
      { pin: 'D5', gpio: 'GPIO14', role: 'Sensor Input', device: 'DHT11 / Sensor', color: '#f97316' }
    ],
    libraries: [
      // { name: 'PubSubClient', header: 'PubSubClient.h', author: 'Nick O\'Leary', required: true }
    ],
    serialCommands: [
      // { cmd: 'STATUS', desc: 'แสดงสถานะ Wi-Fi และ IP Address', response: 'IP=192.168.x.x RSSI=-55dBm' }
    ],
    formulas: [
      // { title: 'ชื่อสูตรหรือเกณฑ์', formula: '...', note: '...' }
    ],
    troubleshooting: [
      // { symptom: 'ต่อ Wi-Fi ไม่ติด', cause: '...', fix: '...' }
    ],
    examTips: [
      'ข้อควรจำสำคัญสำหรับสอบปฏิบัติและสอบทฤษฎีของ Lab นี้'
    ],
    paths: {
      guide3d: '../DTM67-342_Lab6_IoMT/Lab6_3D_Wiring_Guide.html',
      referenceMd: '../DTM67-342_Lab6_IoMT/Lab6_Reference_Guide.md'
    },

    // รองรับ Lab 6–10 ที่เกี่ยวกับ Wi-Fi / HTTP / MQTT / WebServer (ถ้าไม่มีให้ใส่ null)
    networkConfig: {
      protocol: 'Wi-Fi + MQTT / HTTP REST',
      wifiBand: '2.4 GHz Only (ESP8266 ไม่รองรับ 5 GHz)',
      brokerOrEndpoint: 'broker.hivemq.com:1883 หรือ http://192.168.x.x/api',
      topicsOrRoutes: [
        'iomt/dtm67-342/node01/telemetry',
        'iomt/dtm67-342/node01/alert',
        'iomt/dtm67-342/node01/ack'
      ],
      payloadFormat: 'JSON: {"temp":26.4,"rh":58.0,"status":"NORMAL"}',
      securityNotes: 'ห้าม Hardcode รหัส Wi-Fi จริงลงรายงานสาธารณะ; งานคลินิกจริงต้องใช้ TLS/MQTTS + Auth'
    }
  });
  */
})();
