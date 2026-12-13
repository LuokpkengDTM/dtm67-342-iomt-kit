# AI Prompt Template สำหรับสร้างชุด Lab 6 – Lab 10 ให้เข้ากับ DTM67-342 IoMT Kit อัตโนมัติ

คัดลอก Prompt ด้านล่างไปวางพร้อมแนบไฟล์ **PDF ใบปฏิบัติการของอาจารย์** เพื่อให้ AI สร้างไฟล์ครบทั้งชุดตามมาตรฐานของ `DTM67-342_IoMT_Kit` โดยไม่ต้องมานั่งแก้ทีหลัง

---

## Prompt พร้อมใช้งาน (Copy & Paste)

```text
ฉันมีใบปฏิบัติการวิชา DTM67-342 Internet of Things for Medical Application (IoMT) ของ Lab [X] (แนบไฟล์ PDF มาด้วย)
ช่วยสร้างชุดเอกสาร โค้ด และข้อมูลลงใน workspace `d:\Aduino\` ให้ตรงมาตรฐานของ `DTM67-342_IoMT_Kit` ครบทั้ง 5 ส่วนดังนี้:

### กฎมาตรฐานบังคับ (ห้ามละเมิด)
1. บอร์ดมาตรฐาน: NodeMCU 1.0 (ESP-12E Module) | Baud Rate: 115200 | ลอจิก 3.3V | ขา A0 <= 3.20V
2. ผังขา Unified Pinout เดิม:
   - D0 (GPIO16) = Active Buzzer (Output เท่านั้น ห้ามทำ Interrupt!)
   - D1 (GPIO5)  = I2C SCL | D2 (GPIO4) = I2C SDA (Wire.begin(D2, D1))
   - D5 (GPIO14) = DHT11 DATA หรือ Push Button ISR (ถ้าใช้คู่กันต้องย้ายขาและระบุคำเตือนชัดเจน)
   - D6 (GPIO12) = Red LED (+ 330 Ω) | D7 (GPIO13) = Green LED (+ 330 Ω)
   - A0 (ADC0)   = Analog Sensor ผ่าน R1 1kΩ + R2 10kΩ (Vmax = 3.00V)
   - หลีกเลี่ยงขา Boot-strapping (D3, D4, D8) เว้นแต่จำเป็นจริงและต้องระบุคำเตือน
3. กฎ 100% Offline Zero-CORS สำหรับ HTML:
   - ห้ามใช้ CDN (`https://...`), ห้ามใช้ Google Fonts, ห้ามใช้ `<script type="importmap">` หรือ `<script type="module">`
   - ใช้ `<script src="../DTM67-342_IoMT_Kit/vendor/three.bundle.js"></script>` และ classic IIFE `(() => { const THREE = window.THREE; const OrbitControls = window.OrbitControls; ... })();` โดยอิงโครงจาก `d:\Aduino\DTM67-342_IoMT_Kit\templates\LabX_3D_Wiring_Guide_Template.html`

### สิ่งที่ต้องสร้างทั้งหมด
1. **โฟลเดอร์ใบงาน `d:\Aduino\DTM67-342_Lab[X]_IoMT\`**
   - แยกโฟลเดอร์ย่อยสำหรับโค้ด Arduino แต่ละการทดลอง (`Lab[X]_1_.../*.ino`, `Lab[X]_2_.../*.ino`, ...) เขียนแบบ Non-blocking (`millis()`) ตามสเปกใน PDF และตรวจสอบ compile ด้วย `arduino-cli` (`esp8266:esp8266:nodemcuv2`)
2. **คู่มืออ้างอิง `d:\Aduino\DTM67-342_Lab[X]_IoMT\Lab[X]_Reference_Guide.md`**
   - ภาษาไทยชัดเจน มี 6 ส่วนมาตรฐาน:
     1) รายการอุปกรณ์และข้อควรระวังความปลอดภัยทางไฟฟ้า/คลินิก
     2) การตั้งค่า Arduino IDE 2.x และ Library ที่ต้องติดตั้ง
     3) ตารางต่อวงจร Step-by-Step ตรงกับสื่อ 3D
     4) ไกด์ลงมือทำทีละการทดลอง (Playbook)
     5) แนวทางบันทึกตารางผลและสูตรคำนวณ
     6) แนวทางตอบคำถามท้ายปฏิบัติการครบทุกข้อ
3. **สื่อต่อวงจร 3D แบบ Offline `d:\Aduino\DTM67-342_Lab[X]_IoMT\Lab[X]_3D_Wiring_Guide.html`**
   - สร้างจาก `templates/LabX_3D_Wiring_Guide_Template.html`
   - มีปุ่ม `← IoMT Hub` (ซ่อนอัตโนมัติเมื่อเปิดใน iframe)
   - แสดง Step-by-Step wiring + แผงจำลองการทำงาน (Simulator) ให้ตรงกับการทดลองในใบงาน
4. **ไฟล์ Metadata `d:\Aduino\DTM67-342_IoMT_Kit\data\labs\lab[XX].js`** (เลข 2 หลัก เช่น `lab06.js`)
   - ใช้โครงสร้างตาม `data/labs/_lab_template.js` และเรียก `window.IOMT_KIT.registerLab({...})`
   - กรอกครบทั้ง `pinsUsed`, `libraries`, `serialCommands`, `formulas`, `troubleshooting`, `examTips` และ `networkConfig` (หากเป็น Lab Wi-Fi / HTTP / MQTT / WebServer)
5. **อัปเดต Modular Toolbox & ซิงก์ระบบ**
   - หากมีโมดูลใหม่ที่นำไปประยุกต์สอบได้ (เช่น `M09_WiFi_Station`, `M10_MQTT_PubSub`, `M11_Relay_Control`) ให้สร้างไฟล์ `.ino` ใน `DTM67-342_IoMT_Kit\arduino_toolbox\01_Modules\` และเพิ่ม Recipe ใน `data\toolbox_db.js` (รวมถึงเพิ่มอุปกรณ์ใหม่ใน `data\pinout_db.js` ถ้าจำเป็น)
   - ปิดท้ายด้วยการรันคำสั่ง:
     `powershell -ExecutionPolicy Bypass -File d:\Aduino\DTM67-342_IoMT_Kit\scripts\sync_kit.ps1`
   - ตรวจเช็กผลว่า Offline Audit = PASSED (0 external URLs), Library Audit แจ้งสถานะครบถ้วน, และไฟล์ JS ทั้งหมดผ่าน `node --check`
```

---

## คำแนะนำเพิ่มเติมสำหรับ Lab 6–10 (แนวโน้มเนื้อหา IoMT ภาคเครือข่าย)
- **Wi-Fi (ESP8266WiFi):** ระบุใน `networkConfig.wifiBand` เสมอว่า ESP8266 รองรับเฉพาะ **2.4 GHz** และห้ามเขียน `while (WiFi.status() != WL_CONNECTED)` ค้างยาวจนทำให้การแจ้งเตือนเฉพาะที่ (LED/Buzzer/OLED) หยุดทำงาน
- **MQTT / HTTP / WebServer:** เตรียมโหมด **Mock / Serial Test Command** ไว้ด้วยเสมอ เผื่อในห้องสอบ Wi-Fi ขัดข้องหรืออาจารย์ให้ทดสอบแบบ Local
- **ความปลอดภัยข้อมูลทางการแพทย์:** ห้ามใส่รหัสผ่าน Wi-Fi หรือ API Key จริงลงในไฟล์คู่มือหรือรายงานที่จะส่ง และบันทึกประเด็น TLS / RBAC / Audit Trail ไว้ใน `examTips` เพื่อใช้ตอบคำถามทฤษฎี
