/*
 * DTM67-342 IoMT Offline Exam Kit — NodeMCU ESP8266 Pinout, Devices & Safety Database
 * Populates window.IOMT_KIT.pinout for the Interactive Pinout & Conflict Checker
 * and Printable A4 Cheat Sheet.
 */
(function () {
  'use strict';
  if (!window.IOMT_KIT) return;

  window.IOMT_KIT.pinout = {
    pins: [
      {
        label: 'A0',
        gpio: 'ADC0',
        side: 'left',
        order: 1,
        safeGeneral: false,
        interrupt: false,
        bootHazard: false,
        activeLow: false,
        maxVoltage: '3.20V (แนะนำ <= 3.00V ผ่าน R1 1kΩ + R2 10kΩ)',
        maxCurrentMa: 0,
        defaultRole: 'Analog Input (LDR / Potentiometer VR 5k)',
        notes: 'Analog Input 10-bit (0–1023, ~3.13 mV/step) เพียงขาเดียวบน ESP8266 ห้ามจ่ายไฟ 5V เข้าตรงเด็ดขาด!'
      },
      {
        label: '3V3',
        gpio: 'POWER',
        side: 'left',
        order: 2,
        safeGeneral: false,
        interrupt: false,
        bootHazard: false,
        activeLow: false,
        maxVoltage: '3.3V Output',
        maxCurrentMa: 300,
        defaultRole: 'ไฟเลี้ยง 3.3V (DHT11, OLED, LDR, VR 5k)',
        notes: 'จ่ายไฟเลี้ยง 3.3V ให้เซนเซอร์และจอ OLED ห้ามนำมาช็อตกับ GND หรือต่อชนกับราง 5V จาก HW-228'
      },
      {
        label: 'GND',
        gpio: 'GROUND',
        side: 'left',
        order: 3,
        safeGeneral: false,
        interrupt: false,
        bootHazard: false,
        activeLow: false,
        maxVoltage: '0V Reference',
        maxCurrentMa: 0,
        defaultRole: 'กราวด์ร่วม (Common GND)',
        notes: 'ต้องเชื่อมกราวด์ร่วมกันทุกวงจร รวมถึงเมื่อใช้แหล่งจ่าย 5V ภายนอก HW-228 เลี้ยงจอ LCD 16x2 (Lab 4.4)'
      },
      {
        label: 'Vin',
        gpio: '5V / VV',
        side: 'left',
        order: 4,
        safeGeneral: false,
        interrupt: false,
        bootHazard: false,
        activeLow: false,
        maxVoltage: '5.0V USB (VV บนบอร์ด LoLin)',
        maxCurrentMa: 500,
        defaultRole: 'ไฟ 5V จาก USB (ใช้เฉพาะ LCD Lab 4.1 ระยะสั้น)',
        notes: 'ห้ามจ่ายไฟจากขานี้เข้าวงจรแบ่งแรงดันของ A0 หรืออุปกรณ์ 3.3V โดยเด็ดขาด! งานจ่ายไฟ LCD ระยะยาวใช้ HW-228 + Common GND'
      },
      {
        label: 'D0',
        gpio: 'GPIO16',
        side: 'right',
        order: 1,
        safeGeneral: true,
        interrupt: false,
        bootHazard: false,
        activeLow: false,
        maxVoltage: '3.3V',
        maxCurrentMa: 12,
        defaultRole: 'Active Buzzer (Lab 2.3, Lab 5.2–5.3)',
        notes: 'ใช้เป็น Digital Output ขับ Buzzer ได้ดี แต่ NO INTERRUPT (ไม่รองรับ attachInterrupt()), ไม่มี INPUT_PULLUP (มีแต่ INPUT_PULLDOWN_16), มีไฟ HIGH ชั่วขณะตอนบูต'
      },
      {
        label: 'D1',
        gpio: 'GPIO5',
        side: 'right',
        order: 2,
        safeGeneral: true,
        interrupt: true,
        bootHazard: false,
        activeLow: false,
        maxVoltage: '3.3V',
        maxCurrentMa: 12,
        defaultRole: 'I2C SCL (OLED SSD1306 / LCD 16x2)',
        notes: 'ขามาตรฐาน I2C Clock — ใช้ร่วมกับ D2 ผ่าน Wire.begin(D2, D1) ปลอดภัยสูงสุด ไม่มีผลต่อการบูต รองรับ Interrupt หากไม่ได้ใช้ I2C'
      },
      {
        label: 'D2',
        gpio: 'GPIO4',
        side: 'right',
        order: 3,
        safeGeneral: true,
        interrupt: true,
        bootHazard: false,
        activeLow: false,
        maxVoltage: '3.3V',
        maxCurrentMa: 12,
        defaultRole: 'I2C SDA (OLED SSD1306 / LCD 16x2)',
        notes: 'ขามาตรฐาน I2C Data — ใช้ร่วมกับ D1 ผ่าน Wire.begin(D2, D1) แชร์บัส I2C ได้หลายอุปกรณ์หาก Address ไม่ซ้ำกัน'
      },
      {
        label: 'D3',
        gpio: 'GPIO0',
        side: 'right',
        order: 4,
        safeGeneral: false,
        interrupt: true,
        bootHazard: true,
        activeLow: false,
        maxVoltage: '3.3V',
        maxCurrentMa: 12,
        defaultRole: 'สำรอง (Boot-Strapping / FLASH Button)',
        notes: 'BOOT HAZARD: หากถูกดึง LOW ขณะเปิดเครื่อง/รีเซ็ต บอร์ดจะเข้าโหมด Flash และไม่รันโปรแกรม! ใช้เป็นปุ่มสำรองได้เฉพาะเมื่อไม่กดค้างตอนเปิดเครื่อง'
      },
      {
        label: 'D4',
        gpio: 'GPIO2',
        side: 'right',
        order: 5,
        safeGeneral: false,
        interrupt: true,
        bootHazard: true,
        activeLow: true,
        maxVoltage: '3.3V',
        maxCurrentMa: 12,
        defaultRole: 'LED_BUILTIN บนบอร์ด (Active-LOW, Lab 1.1)',
        notes: 'BOOT HAZARD: ต้องเป็น HIGH ขณะบูต และต่ออยู่กับ LED สีน้ำเงินบนโมดูล ESP-12E (LOW = ติด, HIGH = ดับ) จึงควรเลี่ยงการใช้เป็นอินพุตที่ดึงลง GND'
      },
      {
        label: 'D5',
        gpio: 'GPIO14',
        side: 'right',
        order: 6,
        safeGeneral: true,
        interrupt: true,
        bootHazard: false,
        activeLow: false,
        maxVoltage: '3.3V',
        maxCurrentMa: 12,
        defaultRole: 'DHT11 DATA (Lab 1, 5) หรือ Push Button ISR (Lab 2)',
        notes: 'ขา GPIO อเนกประสงค์ปลอดภัย รองรับ Interrupt! ระวังชนกันเมื่อรวม Lab 2 (ปุ่ม) + Lab 5 (DHT11) ต้องย้ายปุ่มไป D6/D7 หรือขาว่างอื่น'
      },
      {
        label: 'D6',
        gpio: 'GPIO12',
        side: 'right',
        order: 7,
        safeGeneral: true,
        interrupt: true,
        bootHazard: false,
        activeLow: false,
        maxVoltage: '3.3V',
        maxCurrentMa: 12,
        defaultRole: 'Red LED ผ่านตัวต้านทาน 330Ω (Lab 2, Lab 5)',
        notes: 'ขา GPIO อเนกประสงค์ปลอดภัย ไม่มีผลต่อการบูต รองรับ PWM และ Interrupt (ใช้แทน D5 ได้เมื่อต่อปุ่มร่วมกับ DHT11)'
      },
      {
        label: 'D7',
        gpio: 'GPIO13',
        side: 'right',
        order: 8,
        safeGeneral: true,
        interrupt: true,
        bootHazard: false,
        activeLow: false,
        maxVoltage: '3.3V',
        maxCurrentMa: 12,
        defaultRole: 'Green LED ผ่านตัวต้านทาน 330Ω (Lab 2, Lab 5)',
        notes: 'ขา GPIO อเนกประสงค์ปลอดภัย ไม่มีผลต่อการบูต รองรับ PWM และ Interrupt'
      },
      {
        label: 'D8',
        gpio: 'GPIO15',
        side: 'right',
        order: 9,
        safeGeneral: false,
        interrupt: true,
        bootHazard: true,
        activeLow: false,
        maxVoltage: '3.3V',
        maxCurrentMa: 12,
        defaultRole: 'สำรอง (Boot-Strapping / Pull-down ภายใน)',
        notes: 'BOOT HAZARD: มี Pull-down ลง GND ภายในและต้องเป็น LOW ขณะบูต หากต่ออุปกรณ์ที่ดึง HIGH (เช่น INPUT_PULLUP หรือ DHT11) จะทำให้บอร์ดบูตไม่ขึ้น!'
      }
    ],

    devices: [
      {
        id: 'dht11',
        name: 'DHT11 Temperature & Humidity Sensor',
        labTags: ['Lab 1', 'Lab 5'],
        category: 'Lab 1–5 Sensors',
        power: '3.3V',
        requiredPins: [
          {
            role: 'DATA',
            defaultPin: 'D5',
            needsInterrupt: false,
            analog: false,
            i2c: false,
            preferredAlts: ['D5', 'D6', 'D7', 'D1', 'D2']
          }
        ],
        defineLines: [
          '#define PIN_DHT {{DATA}}',
          '#define DHT_TYPE DHT11'
        ],
        breadboardHint: 'แถว e10 (DATA), e11 (VCC → L+), e12 (GND → L-) — ตรวจฉลากสกรีนบนบอร์ดจริงทุกครั้ง!',
        notes: 'ต้องเว้นระยะการอ่านอย่างน้อย 2000–2500 ms และตรวจ isnan() เสมอ ห้ามใช้แทนเทอร์โมมิเตอร์วัดไข้ผู้ป่วย'
      },
      {
        id: 'button_isr',
        name: 'Push Button (INPUT_PULLUP + ISR)',
        labTags: ['Lab 2'],
        category: 'Lab 1–5 Input & Alert',
        power: 'GND (Internal Pull-up)',
        requiredPins: [
          {
            role: 'BTN',
            defaultPin: 'D5',
            needsInterrupt: true,
            analog: false,
            i2c: false,
            preferredAlts: ['D5', 'D6', 'D7', 'D3', 'D4']
          }
        ],
        defineLines: [
          '#define PIN_BTN {{BTN}}  // INPUT_PULLUP, FALLING edge (Active-LOW)'
        ],
        breadboardHint: 'วางปุ่ม 4 ขาคร่อมร่องกลางที่ e10/f10 และ e12/f12 (ขาหนึ่งเข้า GPIO อีกขาลง L- GND)',
        notes: 'ต้องรองรับ attachInterrupt() (ห้ามใช้ D0!) ใช้ IRAM_ATTR + volatile flag + Debounce 150 ms; หากใช้คู่ DHT11 จะชน D5 ต้อง Auto-Remap'
      },
      {
        id: 'led_red',
        name: 'Red Alert LED (+ 330 Ω Resistor)',
        labTags: ['Lab 2', 'Lab 5'],
        category: 'Lab 1–5 Input & Alert',
        power: 'GPIO 3.3V (ผ่าน 330 Ω)',
        requiredPins: [
          {
            role: 'RED_LED',
            defaultPin: 'D6',
            needsInterrupt: false,
            analog: false,
            i2c: false,
            preferredAlts: ['D6', 'D7', 'D5', 'D0', 'D8']
          }
        ],
        defineLines: [
          '#define PIN_RED {{RED_LED}}'
        ],
        breadboardHint: 'R1 (330 Ω ส้ม-ส้ม-น้ำตาล-ทอง) d16→d20, LED แดง ขายาว(+) b20 / ขาสั้น(-) b22 → L- GND',
        notes: 'ห้ามต่อ LED ตรงเข้าขา GPIO โดยไม่มีตัวต้านทาน 220–330 Ω เด็ดขาด (กระแสสูงสุดต่อขา ESP8266 ~12 mA)'
      },
      {
        id: 'led_green',
        name: 'Green Normal LED (+ 330 Ω Resistor)',
        labTags: ['Lab 2', 'Lab 5'],
        category: 'Lab 1–5 Input & Alert',
        power: 'GPIO 3.3V (ผ่าน 330 Ω)',
        requiredPins: [
          {
            role: 'GREEN_LED',
            defaultPin: 'D7',
            needsInterrupt: false,
            analog: false,
            i2c: false,
            preferredAlts: ['D7', 'D6', 'D5', 'D0', 'D8']
          }
        ],
        defineLines: [
          '#define PIN_GREEN {{GREEN_LED}}'
        ],
        breadboardHint: 'R2 (330 Ω ส้ม-ส้ม-น้ำตาล-ทอง) d24→d28, LED เขียว ขายาว(+) b28 / ขาสั้น(-) b30 → L- GND',
        notes: 'ใช้แสดงสถานะ READY / NORMAL — ตรวจขั้วขายาว (+) เข้าฝั่งตัวต้านทาน ขาสั้น (-) ลง GND'
      },
      {
        id: 'buzzer',
        name: 'Active Buzzer (Local Audio Alert)',
        labTags: ['Lab 2.3', 'Lab 5'],
        category: 'Lab 1–5 Input & Alert',
        power: 'GPIO 3.3V (หรือ 3-pin Module 3.3V)',
        requiredPins: [
          {
            role: 'BUZZER',
            defaultPin: 'D0',
            needsInterrupt: false,
            analog: false,
            i2c: false,
            preferredAlts: ['D0', 'D8', 'D6', 'D7']
          }
        ],
        defineLines: [
          '#define PIN_BUZZER {{BUZZER}}  // Active-HIGH (โมดูล 3 ขาบางรุ่น Active-LOW)'
        ],
        breadboardHint: 'แถว d2 (+) → D0, d5 (-) → L- GND (ใกล้ขา D0 ด้านบนของ NodeMCU)',
        notes: 'D0 เหมาะกับ Buzzer เพราะเป็น Output ไม่ต้องใช้ Interrupt หากใช้โมดูล 3 ขาแล้วดังสลับสถานะให้สลับลอจิก Active-LOW'
      },
      {
        id: 'ldr_adc',
        name: 'LDR Light Sensor (+ 1kΩ / 10kΩ Divider)',
        labTags: ['Lab 3', 'Lab 4.3'],
        category: 'Lab 1–5 Sensors',
        power: '3.3V (Voltage Divider Max 3.00V)',
        requiredPins: [
          {
            role: 'LDR_ADC',
            defaultPin: 'A0',
            needsInterrupt: false,
            analog: true,
            i2c: false,
            preferredAlts: ['A0']
          }
        ],
        defineLines: [
          '#define PIN_LDR {{LDR_ADC}}  // 10-bit ADC (0..1023), V_FS = 3.20V'
        ],
        breadboardHint: 'Lab 3: R1(1k) e5→e9, LDR d9→d15, R2(10k) e15→e21, A0→a15 | Lab 4.3: LDR AO→a10, R1 e10→e15, R2 e15→e21',
        notes: 'ESP8266 มีขา A0 เพียงขาเดียว ไม่สามารถต่อร่วมกับ Potentiometer VR 5k พร้อมกันได้โดยตรง (ต้องเลือกทีละตัวหรือใช้ Analog Mux)'
      },
      {
        id: 'pot_vr5k',
        name: 'Potentiometer VR 5 kΩ (+ 1kΩ / 10kΩ Divider)',
        labTags: ['Lab 4.4'],
        category: 'Lab 1–5 Sensors',
        power: '3.3V (Voltage Divider Max 3.00V)',
        requiredPins: [
          {
            role: 'POT_ADC',
            defaultPin: 'A0',
            needsInterrupt: false,
            analog: true,
            i2c: false,
            preferredAlts: ['A0']
          }
        ],
        defineLines: [
          '#define PIN_POT {{POT_ADC}}  // Max 3.00V via R1 1kΩ + R2 10kΩ'
        ],
        breadboardHint: 'VR ขาซ้าย b5→3V3, Wiper b7→R1(1k e7→e15), ขาขวา b9→GND, R2(10k e15→e21→GND), A0→a15',
        notes: 'ชนกับ LDR บนขา A0 หากเลือกพร้อมกัน! ขาซ้ายของ VR ต้องต่อ 3V3 เท่านั้น ห้ามต่อราง 5V ของ HW-228'
      },
      {
        id: 'oled_i2c',
        name: 'OLED I2C SSD1306 (128×64)',
        labTags: ['Lab 4', 'Lab 5'],
        category: 'Lab 1–5 Displays (I2C)',
        power: '3.3V',
        i2cAddr: '0x3C / 0x3D',
        requiredPins: [
          {
            role: 'SDA',
            defaultPin: 'D2',
            needsInterrupt: false,
            analog: false,
            i2c: true,
            preferredAlts: ['D2']
          },
          {
            role: 'SCL',
            defaultPin: 'D1',
            needsInterrupt: false,
            analog: false,
            i2c: true,
            preferredAlts: ['D1']
          }
        ],
        defineLines: [
          '#define PIN_I2C_SDA {{SDA}}',
          '#define PIN_I2C_SCL {{SCL}}',
          '#define OLED_ADDR 0x3C  // สแกนยืนยันด้วย I2C Scanner (0x3C หรือ 0x3D)'
        ],
        breadboardHint: 'ต่อตรงราง L+ (3V3), L- (GND), D2→SDA (น้ำเงิน), D1→SCL (เขียว) — ตรวจลำดับ VCC/GND บนบอร์ดจริง!',
        notes: 'แชร์บัส I2C (D2/D1) ร่วมกับ LCD 16x2 หรือเซนเซอร์ I2C อื่นได้อย่างปลอดภัยเพราะ Address ต่างกัน (0x3C vs 0x27)'
      },
      {
        id: 'lcd_i2c',
        name: 'LCD 16×2 I2C (PCF8574 Backpack)',
        labTags: ['Lab 4.1', 'Lab 4.4'],
        category: 'Lab 1–5 Displays (I2C)',
        power: '5V via HW-228 + Common GND',
        i2cAddr: '0x27 / 0x3F',
        requiredPins: [
          {
            role: 'SDA',
            defaultPin: 'D2',
            needsInterrupt: false,
            analog: false,
            i2c: true,
            preferredAlts: ['D2']
          },
          {
            role: 'SCL',
            defaultPin: 'D1',
            needsInterrupt: false,
            analog: false,
            i2c: true,
            preferredAlts: ['D1']
          }
        ],
        defineLines: [
          '#define PIN_I2C_SDA {{SDA}}',
          '#define PIN_I2C_SCL {{SCL}}',
          '#define LCD_ADDR 0x27  // สแกนยืนยันด้วย I2C Scanner (0x27 หรือ 0x3F)'
        ],
        breadboardHint: 'ใช้ HW-228 ชุดพินซ้าย (5V OUT / GND) เลี้ยง LCD + เชื่อม Common GND กับ NodeMCU + D2→SDA, D1→SCL',
        notes: 'แชร์บัส I2C ร่วมกับ OLED ได้หาก Address ไม่ซ้ำ (0x27 vs 0x3C) หากจอขึ้นบล็อกขาวให้หมุนปุ่ม Contrast สีฟ้าด้านหลัง'
      },
      {
        id: 'wifi_mqtt',
        name: 'Wi-Fi / HTTP / MQTT Client (Software)',
        labTags: ['Lab 6–10'],
        category: 'Future Lab 6–10',
        power: 'Internal ESP8266 RF (3.3V)',
        requiredPins: [],
        defineLines: [
          '// Wi-Fi / MQTT ใช้โมดูลไร้สายภายใน ESP8266 (0 ขา GPIO)',
          '// #include <ESP8266WiFi.h>  // ห้ามใช้ delay() ยาวใน loop() เพื่อไม่ให้หลุดเชื่อมต่อ!'
        ],
        breadboardHint: 'ไม่ต้องต่อสายเพิ่ม — ระวังอย่าให้โค้ด Blocking นานเกินไป (เรียก yield() หรือใช้ millis())',
        notes: 'ใช้พลังงานกระชากช่วงส่ง Wi-Fi ควรใช้สาย USB Data คุณภาพดี และแยก non-blocking reconnect timer'
      },
      {
        id: 'relay_mod',
        name: 'Relay Module 1-CH (Actuator Control)',
        labTags: ['Lab 6–10'],
        category: 'Future Lab 6–10',
        power: '5V (แยกแหล่งจ่าย HW-228 + Common GND)',
        requiredPins: [
          {
            role: 'RELAY_IN',
            defaultPin: 'D6',
            needsInterrupt: false,
            analog: false,
            i2c: false,
            preferredAlts: ['D6', 'D7', 'D0', 'D5']
          }
        ],
        defineLines: [
          '#define PIN_RELAY {{RELAY_IN}}  // ตรวจชนิดโมดูล Active-LOW หรือ Active-HIGH ก่อนจ่ายไฟ'
        ],
        breadboardHint: 'วางโซน Actuator ด้านล่าง Breadboard แยกจากโซนเซนเซอร์ ระวังโหลดไฟฟ้าแรงสูง',
        notes: 'โมดูลรีเลย์จำนวนมากทำงานแบบ Active-LOW และอาจกระตุกขณะบูตหากต่อกับขา D0/D3/D4 แนะนำใช้ D6 หรือ D7'
      },
      {
        id: 'servo_mod',
        name: 'Micro Servo SG90 (PWM Control)',
        labTags: ['Lab 6–10'],
        category: 'Future Lab 6–10',
        power: '5V via HW-228 + Common GND',
        requiredPins: [
          {
            role: 'SERVO_PWM',
            defaultPin: 'D7',
            needsInterrupt: false,
            analog: false,
            i2c: false,
            preferredAlts: ['D7', 'D6', 'D5', 'D8']
          }
        ],
        defineLines: [
          '#define PIN_SERVO {{SERVO_PWM}}  // ใช้ #include <Servo.h>'
        ],
        breadboardHint: 'สายสีน้ำตาล=GND (ร่วม), สีแดง=5V (HW-228), สีส้ม=PWM GPIO (D6/D7)',
        notes: 'ห้ามดึงไฟ 5V ขับ Servo ตรงจากบอร์ดหากหมุนหนัก เพราะแรงดันตกจะทำให้ ESP8266 รีเซ็ต (Brownout)'
      },
      {
        id: 'ultrasonic_hcsr04',
        name: 'Ultrasonic HC-SR04 (Distance + Divider 2.2kΩ/3.3kΩ)',
        labTags: ['Lab 6'],
        category: 'Motion, Proximity & Tilt',
        power: '5V จากขา VV (ขา ECHO ต้องผ่าน Voltage Divider 2.2kΩ/3.3kΩ เหลือ 3.0V!)',
        requiredPins: [
          {
            role: 'TRIG',
            defaultPin: 'D5',
            needsInterrupt: false,
            analog: false,
            i2c: false,
            preferredAlts: ['D5', 'D6', 'D0', 'D7']
          },
          {
            role: 'ECHO',
            defaultPin: 'D6',
            needsInterrupt: false,
            analog: false,
            i2c: false,
            preferredAlts: ['D6', 'D7', 'D5']
          }
        ],
        defineLines: [
          'const uint8_t TRIG_PIN = {{TRIG}};',
          'const uint8_t ECHO_PIN = {{ECHO}};  // ผ่าน Voltage Divider R1=2.2kΩ + R2=3.3kΩ (5V → 3.0V) เสมอ!'
        ],
        breadboardHint: 'เสียบ HC-SR04 ที่ j17–j20, วาง R1 2.2kΩ คร่อมร่องกลาง f19→e19, R2 3.3kΩ d19→d22→L-, ต่อ a19→D6',
        notes: 'ห้ามต่อขา ECHO (5V) เข้า GPIO ของ ESP8266 โดยตรง และหาก pulseIn คืนค่า 0 คือ NO_ECHO / SENSOR_FAULT ไม่ใช่ระยะ 0 cm'
      },
      {
        id: 'pir_hcsr501',
        name: 'PIR Motion Sensor HC-SR501 (Infrared)',
        labTags: ['Lab 6'],
        category: 'Motion, Proximity & Tilt',
        power: '5V จากขา VV (เอาต์พุต OUT เป็นลอจิก 3.3V โดยตรง)',
        requiredPins: [
          {
            role: 'PIR_OUT',
            defaultPin: 'D7',
            needsInterrupt: false,
            analog: false,
            i2c: false,
            preferredAlts: ['D7', 'D6', 'D5', 'D2']
          }
        ],
        defineLines: [
          'const uint8_t PIR_PIN = {{PIR_OUT}};  // รอ Warm-up 60 วินาที (WARMUP_MS = 60000UL)'
        ],
        breadboardHint: 'วางด้านขวา Breadboard: VCC→R+(5V), GND→R-(GND), OUT→D7; หมุน Time-Delay CCW ต่ำสุดเพื่อทดสอบไว',
        notes: 'ภายในมี 3.3V Regulator (BISS0001) จึงต่อ OUT เข้า GPIO ได้ตรง ต้องรอช่วง Warm-up 60 วินาทีและระวังค่า HIGH ค้างตาม Time-Delay'
      },
      {
        id: 'tilt_sw520d',
        name: 'Tilt Switch SW-520D (2-Pin Orientation)',
        labTags: ['Lab 6'],
        category: 'Motion, Proximity & Tilt',
        power: 'ไม่ต้องใช้ไฟเลี้ยง (ต่อระหว่าง GPIO INPUT_PULLUP กับ GND)',
        requiredPins: [
          {
            role: 'TILT',
            defaultPin: 'D2',
            needsInterrupt: false,
            analog: false,
            i2c: false,
            preferredAlts: ['D2', 'D5', 'D6', 'D7']
          }
        ],
        defineLines: [
          'const uint8_t TILT_PIN = {{TILT}};  // pinMode(TILT_PIN, INPUT_PULLUP) + Debounce 80 ms'
        ],
        breadboardHint: 'เสียบ SW-520D ที่ e13–e15 (a13→D2, a15→L- GND) หรือใช้สาย M–F ยาวออกมาเพื่อให้เอียง 90° สะดวก',
        notes: 'ใช้ INPUT_PULLUP ป้องกันขา Floating และใช้ Debouncing 80 ms กรอง Switch Bounce ของลูกบอลโลหะด้านใน'
      },
      {
        id: 'i2c_sensor_extra',
        name: 'Extra I2C Medical/Env Sensor (MAX30102 / BH1750 / SHT31)',
        labTags: ['Lab 6–10'],
        category: 'Future Lab 6–10',
        power: '3.3V',
        i2cAddr: '0x57 / 0x23 / 0x44 (ไม่ซ้ำจอ OLED/LCD)',
        requiredPins: [
          {
            role: 'SDA',
            defaultPin: 'D2',
            needsInterrupt: false,
            analog: false,
            i2c: true,
            preferredAlts: ['D2']
          },
          {
            role: 'SCL',
            defaultPin: 'D1',
            needsInterrupt: false,
            analog: false,
            i2c: true,
            preferredAlts: ['D1']
          }
        ],
        defineLines: [
          '#define PIN_I2C_SDA {{SDA}}',
          '#define PIN_I2C_SCL {{SCL}}',
          '// แชร์บัส I2C เดียวกับ OLED/LCD ได้ทันที — รัน Bench_QuickCheck [I] เช็ก Address ก่อนเสมอ'
        ],
        breadboardHint: 'ต่อขนานเข้าสาย D2 (SDA) และ D1 (SCL) เดิมบน Breadboard พร้อมไฟเลี้ยง 3.3V และ GND',
        notes: 'บัส I2C รองรับหลายอุปกรณ์พร้อมกันตราบใดที่ Address ไม่ซ้ำ (เช่น OLED 0x3C + MAX30102 0x57 + BH1750 0x23)'
      }
    ],

    rules: [
      {
        title: 'ถอดสาย USB และปิดสวิตช์ HW-228 ทุกครั้งก่อนต่อหรือสลับสาย',
        detail: 'ป้องกันการลัดวงจรเมื่อเสียบขา VCC/GND สลับด้าน โดยเฉพาะโมดูล DHT11 และ OLED ที่แต่ละล็อตเรียงขาไม่เหมือนกัน',
        severity: 'danger'
      },
      {
        title: 'ลอจิก ESP8266 เป็น 3.3V และขา A0 รับได้ไม่เกิน 3.20V',
        detail: 'ห้ามจ่ายไฟ 5V (Vin/VV) เข้าขา A0 หรือ GPIO ตรง ๆ ให้ใช้ไฟ 3V3 ผ่านวงจรแบ่งแรงดัน R1=1kΩ + R2=10kΩ เพื่อจำกัดเพดานสูงสุดไว้ที่ 3.00V (≤ 3.20V)',
        severity: 'danger'
      },
      {
        title: 'ห้ามต่อ LED ตรงเข้าขา GPIO โดยไม่มีตัวต้านทาน 220–330 Ω',
        detail: 'ขา GPIO ของ ESP8266 จ่ายกระแสได้สูงสุด ~12 mA ต้องอนุกรมตัวต้านทาน 330 Ω (ส้ม-ส้ม-น้ำตาล-ทอง) หรือ 220 Ω (แดง-แดง-น้ำตาล-ทอง) ทุกดวง',
        severity: 'danger'
      },
      {
        title: 'ระวังขา Boot-Strapping (D3 / D4 / D8) และข้อจำกัดของ D0',
        detail: 'D3 (GPIO0) และ D4 (GPIO2) ต้องเป็น HIGH ตอนบูต, D8 (GPIO15) ต้องเป็น LOW ตอนบูต ส่วน D0 (GPIO16) ไม่รองรับ attachInterrupt() แต่ใช้ขับ Active Buzzer ได้ดี',
        severity: 'warning'
      },
      {
        title: 'ใช้ HW-228 จ่ายไฟ 5V ให้ LCD 16×2 ต้องเชื่อม Common GND เสมอ',
        detail: 'เสียบเฉพาะชุดพินซ้าย (5V OUT / GND) ของ HW-228, ปล่อยว่าง 3V3 OUT, ห้ามเสียบชุดขวา DC-IN/OUT (9–12V!) และต้องเชื่อม GND ของ HW-228 เข้ากับ NodeMCU GND',
        severity: 'warning'
      },
      {
        title: 'ห้ามเรียก Serial.println() หรือ delay() ภายในฟังก์ชัน ISR',
        detail: 'ISR บน ESP8266 ต้องใส่ IRAM_ATTR ทำงานให้สั้นที่สุด (ตั้ง volatile flag อย่างเดียว) แล้วค่อยประมวลผลใน loop() เพื่อป้องกัน WDT Reset / Deadlock',
        severity: 'info'
      }
    ],

    breadboardZones: [
      {
        rows: 'Rows 2–5',
        device: 'Active Buzzer (2-Pin)',
        pins: 'd2 (+) → D0, d5 (-) → L- GND',
        labs: ['Lab 2.3', 'Lab 5.2', 'Lab 5.3']
      },
      {
        rows: 'Rows 5–9 (VR) / 5–15 (LDR)',
        device: 'Analog Voltage Divider (R1 1kΩ + LDR/VR + R2 10kΩ)',
        pins: '3V3 → แถวบน, จุดร่วมแถว 15 → A0, ขาล่าง R2 แถว 21 → L- GND',
        labs: ['Lab 3', 'Lab 4.3', 'Lab 4.4']
      },
      {
        rows: 'Rows 10–12',
        device: 'DHT11 Module หรือ Tactile Push Button (เลือก 1 หรือย้ายขา)',
        pins: 'DHT11: e10(DATA→D5), e11(VCC), e12(GND) | ปุ่มกด: คร่อม e10/f10 & e12/f12 (a10→D5, a12→GND)',
        labs: ['Lab 1.2–1.3', 'Lab 2', 'Lab 5']
      },
      {
        rows: 'Rows 16–22',
        device: 'Red Alert LED + R1 (330 Ω)',
        pins: 'R1 d16→d20 (a16→D6), Red LED (+) b20 / (-) b22 (a22→L- GND)',
        labs: ['Lab 2', 'Lab 5.2', 'Lab 5.3']
      },
      {
        rows: 'Rows 24–30',
        device: 'Green Status LED + R2 (330 Ω)',
        pins: 'R2 d24→d28 (a24→D7), Green LED (+) b28 / (-) b30 (a30→L- GND)',
        labs: ['Lab 2', 'Lab 5.2', 'Lab 5.3']
      },
      {
        rows: 'Power Rails (L+ / L-) & I2C Bus',
        device: 'รางไฟ 3.3V / GND และจอ I2C (OLED / LCD)',
        pins: 'NodeMCU 3V3→L+, GND→L-, D2→SDA (น้ำเงิน), D1→SCL (เขียว) — LCD ใช้ 5V จาก HW-228 + Common GND',
        labs: ['Lab 1', 'Lab 2', 'Lab 4', 'Lab 5']
      },
      {
        rows: 'Lab 6 Unified Zones (Rows 2–29)',
        device: 'HC-SR04 + Divider 2.2k/3.3k + PIR + Tilt + LEDs + Buzzer',
        pins: '5V(VV)→L+/R+ • Buzzer d2/d5 (D0) • Red LED b9/b11 (D1) • Tilt e13/e15 (D2) • HC-SR04 j17–j20 (D5/D6 ผ่าน R1 f19→e19 + R2 d19→d22) • PIR (D7) • Green LED b27/b29 (D8)',
        labs: ['Lab 6']
      }
    ]
  };
})();
