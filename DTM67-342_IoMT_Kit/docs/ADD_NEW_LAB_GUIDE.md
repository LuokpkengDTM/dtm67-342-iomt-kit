# คู่มือเพิ่มใบงานใหม่ (Lab 7 – Lab 10) ใน 5 นาที — DTM67-342 IoMT Kit

ระบบ **DTM67-342 IoMT Offline Exam Kit** ถูกออกแบบให้เป็นแบบ **Auto-Discovery** (ตรวจจับใบงานอัตโนมัติ) โดยปัจจุบันรองรับครบแล้วตั้งแต่ **Lab 1 ถึง Lab 6** (ล่าสุดคือ **Lab 6: Motion, Proximity and Tilt Sensing for IoMT** — HC-SR04 + PIR HC-SR501 + Tilt Switch SW-520D) และพร้อมขยายสู่ **Lab 7 – Lab 10** (เช่น Wi-Fi, HTTP REST, MQTT, Web Server, Actuator/Relay/Servo หรือเซนเซอร์ทางการแพทย์ I2C เพิ่มเติม) โดยไม่ต้องแก้โค้ดหน้าเว็บหลักด้วยมือ

---

## ขั้นตอนเพิ่ม Lab ใหม่ (ตัวอย่าง: เพิ่ม Lab 7)

### ขั้นที่ 1: สร้างโฟลเดอร์ใบงานข้างเคียง (Sibling Folder)
สร้างโฟลเดอร์ให้อยู่ในระดับเดียวกับ `DTM67-342_IoMT_Kit` ภายใน `D:\IoMT2569\` โดยใช้รูปแบบชื่อมาตรฐาน:

```text
D:\IoMT2569\
├── DTM67-342_IoMT_Kit\
├── DTM67-342_Lab1_IoMT\            (NodeMCU & DHT11)
├── DTM67-342_Lab2_IoMT\            (Digital I/O, Interrupt & Nurse Call)
├── DTM67-342_Lab3_IoMT\            (Analog LDR A0 & Moving Average)
├── DTM67-342_Lab4_IoMT\            (I2C OLED SSD1306 & LCD 16×2)
├── DTM67-342_Lab5_IoMT\            (Environmental Alert & Hysteresis)
├── DTM67-342_Lab6_IoMT\            (Motion, Proximity & Tilt Sensing — เสร็จแล้ว!)
└── DTM67-342_Lab7_IoMT\            <-- โฟลเดอร์ใหม่!
    ├── DTM67-342_IoMT_Lab_7.pdf    (ใบปฏิบัติการ / รายงาน PDF หรือ DOCX)
    ├── Lab7_Reference_Guide.md     (คู่มืออ้างอิง Markdown)
    ├── Lab7_3D_Wiring_Guide.html   (สื่อต่อวงจร 3D แบบ 100% Offline)
    ├── Lab7_1_TopicName\
    │   └── Lab7_1_TopicName.ino
    └── Lab7_2_TopicName\
        └── Lab7_2_TopicName.ino
```

> **ข้อสำคัญเรื่องสื่อ 3D Offline:**
> หากสร้างไฟล์ `Lab7_3D_Wiring_Guide.html` ใหม่ ให้คัดลอกโครงเริ่มต้นจาก
> `DTM67-342_IoMT_Kit\templates\LabX_3D_Wiring_Guide_Template.html`
> ซึ่งผูกกับ `../DTM67-342_IoMT_Kit/vendor/three.bundle.js` เรียบร้อยแล้ว (**ห้ามใช้ลิงก์ CDN / `https://` / Google Fonts / `importmap`** เพื่อให้ผ่าน Offline Audit 100%)

---

### ขั้นที่ 2: สร้างไฟล์ Metadata ของ Lab ใหม่
1. คัดลอกไฟล์เทมเพลต:
   - จาก: `DTM67-342_IoMT_Kit\data\labs\_lab_template.js`
   - เป็น: `DTM67-342_IoMT_Kit\data\labs\lab07.js` *(ใช้เลข 2 หลักเสมอ: `lab07.js`, `lab08.js`, ..., `lab10.js`)*
2. เปิด `lab07.js` ลบเครื่องหมายคอมเมนต์ `/* ... */` ออก แล้วกรอกข้อมูลให้ครบ:
   - `id: 7`, `code: 'Lab 7'`, `folderName: 'DTM67-342_Lab7_IoMT'`
   - `title`, `shortTitle`, `category`, `status: 'completed'`, `summary`
   - `pinsUsed`, `libraries`, `serialCommands`, `formulas`, `troubleshooting`, `examTips`
   - `networkConfig`: หากเป็นแลป Wi-Fi / HTTP / MQTT / WebServer ให้กรอก protocol, broker/endpoint, topics/routes, payloadFormat (หากไม่มีให้ใส่ `null`)

> **ทิปความเร็วสูงสุด:** ใช้ Prompt สำเร็จรูปใน [AI_LAB_PROMPT_TEMPLATE.md](file:///D:/IoMT2569/DTM67-342_IoMT_Kit/docs/AI_LAB_PROMPT_TEMPLATE.md) แนบคู่กับไฟล์ PDF ใบงานของอาจารย์ เพื่อให้ AI สร้างไฟล์ `.ino`, `Reference_Guide.md`, `3D_Wiring_Guide.html`, และ `lab07.js` ให้ตรงสเปกทั้งชุดในครั้งเดียว!

---

### ขั้นที่ 3: เพิ่มโมดูลโค้ดใหม่ลง Toolbox และอัปเดตฐานข้อมูลขา/ตัวต้านทาน
1. สร้างโฟลเดอร์ย่อยและไฟล์ `.ino` ใน:
   `DTM67-342_IoMT_Kit\arduino_toolbox\01_Modules\M11_TopicName\M11_TopicName.ino`
   *(ปัจจุบันมี `M01`–`M10` ครบแล้ว โดย `M09_Ultrasonic_HCSR04` และ `M10_PIR_Tilt_Debounce` คือโมดูลจาก Lab 6)*
2. เพิ่มรายการ Recipe ใหม่ลงในอาร์เรย์ `recipes` ของไฟล์ `DTM67-342_IoMT_Kit\data\toolbox_db.js` โดยระบุ `relPath` ให้ตรงกับไฟล์ `.ino`
3. *(ถ้ามีอุปกรณ์ฮาร์ดแวร์ใหม่)* เพิ่ม Device Profile และโซน Breadboard ลงใน `DTM67-342_IoMT_Kit\data\pinout_db.js` และเพิ่มค่าตัวต้านทานใหม่ลง `data\registry_init.js` (หากมีค่าใหม่)
4. หาก Lab ใหม่ใช้ไลบรารีภายนอกเพิ่ม (เช่น `PubSubClient`, `ArduinoJson`) ให้ติดตั้งผ่าน Arduino IDE Library Manager ให้เรียบร้อยใน `D:\IoMT2569\libraries\`
5. เพิ่มลิงก์ด่วนไปยังสื่อ 3D ของ Lab ใหม่ใน `D:\IoMT2569\index.html`

---

### ขั้นที่ 4: รันสคริปต์ซิงก์อัตโนมัติ (1 คำสั่งเดียวจบ!)
เปิด PowerShell ใน `D:\IoMT2569\DTM67-342_IoMT_Kit\` แล้วรัน:

```powershell
powershell -ExecutionPolicy Bypass -File scripts\sync_kit.ps1
```

สคริปต์จะทำงานทั้งหมดให้อัตโนมัติภายใน ~2 วินาที:
1. อ่าน `LabX_Reference_Guide.md`, ไฟล์ `.ino` ทุกตัว และไฟล์ `.pdf/.docx` ใน `DTM67-342_LabX_IoMT\` แล้วสร้าง `data/labs/labXX_bundle.js` (Zero-CORS)
2. สแกน **Offline Readiness Audit** ตรวจจับลิงก์ `http://` / `https://` ที่หลงเหลือในไฟล์ HTML ทุกตัว
3. สแกน **Arduino Library Audit** เช็กว่ามีไลบรารีครบใน `D:\IoMT2569\libraries\` หรือยังขาดตัวไหน
4. ซิงก์โค้ด `.ino` ล่าสุดจาก `arduino_toolbox/` เข้าสู่หน้าเว็บ
5. อัปเดตแท็ก `<script>` ระหว่าง `<!-- IOMT_LAB_SCRIPTS_START -->` ... `<!-- IOMT_LAB_SCRIPTS_END -->` ใน `index.html` และ `cheat_sheet_print.html` ให้อัตโนมัติ!

---

### ขั้นที่ 5: ตรวจสอบและส่งออกลง USB วันสอบ
1. ดับเบิลคลิก `DTM67-342_IoMT_Kit\index.html` เพื่อเช็กว่า **Lab ใหม่** ขึ้นในแถบซ้ายครบทั้ง 4 แท็บ (คู่มือ, 3D, `.ino`, ใบงาน PDF) และแถบสถานะขึ้น **Offline 100%**
2. เมื่อพร้อมนำเข้าห้องสอบ ให้รันสคริปต์ส่งออกชุด USB สะอาด (ไม่ติดไฟล์ backup หรือไลบรารีที่ไม่เกี่ยว):

```powershell
powershell -ExecutionPolicy Bypass -File scripts\export_usb_bundle.ps1 -Destination "E:\DTM67-342_IoMT_ExamBundle"
```
*(หากไม่ระบุ `-Destination` ระบบจะส่งออกไว้ที่ `D:\IoMT2569\_EXPORT_EXAM_USB\DTM67-342_IoMT_ExamBundle` พร้อมไฟล์ `READ_FIRST_EXAM_DAY.txt`)*

---

### ขั้นที่ 6: อัปเดตขึ้น GitHub (Web Portal / Backup)
รีโปหลักของโปรเจกต์อยู่ที่ `https://github.com/LuokpkengDTM/dtm67-342-iomt-kit.git` (สาขา `main`):

```powershell
cd D:\IoMT2569
git status -sb
git add index.html DTM67-342_Lab7_IoMT/ DTM67-342_IoMT_Kit/
git commit -m "feat(lab7): add Lab 7 3D guide, sketches, reference and sync IoMT Kit"
git push origin main
```

> **ข้อควรระวังก่อน Push:** ห้าม commit ไฟล์รหัสผ่าน/API Key (`config.h`, `.env.local`), ไฟล์ชั่วคราว (`_EXPORT_EXAM_USB/`, `_backups/`) หรือโฟลเดอร์โปรเจกต์อื่นที่ไม่เกี่ยวข้องโดยไม่ตรวจสอบ `git status` ก่อน

---

## เช็กลิสต์ก่อนปิดงานหลังเพิ่ม Lab ใหม่
- [ ] ชื่อโฟลเดอร์เป็น `DTM67-342_LabX_IoMT` วางข้าง `DTM67-342_IoMT_Kit` ใน `D:\IoMT2569\`
- [ ] มีไฟล์ `data/labs/labXX.js` (เลข 2 หลัก เช่น `lab06.js`, `lab07.js`, `lab10.js`)
- [ ] โค้ด `.ino` ทุกไฟล์ (รวมโมดูลใน `arduino_toolbox/`) ผ่านการ Verify ด้วยบอร์ด `NodeMCU 1.0 (ESP-12E Module)` ที่ `115200 baud`
- [ ] รัน `scripts\sync_kit.ps1` แล้ว `Offline Audit` = **PASSED (0 issues)** และ `node --check` ผ่านทุกไฟล์ JS
- [ ] ไลบรารีใน `Library Audit` เป็น **PRESENT** ครบทุกตัวที่ต้องใช้สอบ
- [ ] ทดสอบเปิดหน้า `LabX_3D_Wiring_Guide.html` และ `DTM67-342_IoMT_Kit\index.html` ไม่มี Console Error และ Push ขึ้น GitHub (`origin/main`) เรียบร้อย
