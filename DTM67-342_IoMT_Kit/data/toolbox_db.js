/*
 * DTM67-342 IoMT Offline Exam Kit — 3-Layer Modular Arduino Toolbox Database
 * Populates window.IOMT_KIT.toolbox = { categories: [...], recipes: [...] }
 * Note: Running scripts/sync_kit.ps1 automatically syncs each recipe's `code`
 * directly from the compile-verified .ino files under arduino_toolbox/ when present.
 */
(function () {
  'use strict';
  if (!window.IOMT_KIT) return;

  window.IOMT_KIT.toolbox = {
    categories: [
      { id: 'diagnostics', label: 'Layer A: ตรวจฮาร์ดแวร์ 30 วิ (Diagnostics)' },
      { id: 'sensors',     label: 'Layer B: เซนเซอร์ & อินพุต (M01–M02, M04, M09–M10)' },
      { id: 'outputs',     label: 'Layer B: จอแสดงผล & แจ้งเตือน (M03, M05–M06)' },
      { id: 'logic',       label: 'Layer B: ลอจิก & Serial Parser (M07–M08)' },
      { id: 'starter',     label: 'Layer C: โครงโค้ดเริ่มสอบ (Exam Starter)' },
      { id: 'future',      label: 'Future Lab 7–10 (Wi-Fi / HTTP / MQTT)' }
    ],

    recipes: [
      {
        id: 'bench_quickcheck',
        title: 'Bench_QuickCheck — เครื่องมือเช็กบอร์ด/I2C/LED/ปุ่ม/A0 ภายใน 30 วินาที',
        category: 'diagnostics',
        labs: ['Lab 1', 'Lab 2', 'Lab 3', 'Lab 4', 'Lab 5'],
        pins: ['D2 (SDA)', 'D1 (SCL)', 'D6 (Red)', 'D7 (Green)', 'D0 (Buzzer)', 'D5 (Btn/DHT)', 'A0 (ADC)'],
        libraries: ['Wire.h (Built-in)', 'DHT.h (Optional: ตั้ง CHECK_DHT11 1)'],
        relPath: 'arduino_toolbox/00_Diagnostics/Bench_QuickCheck/Bench_QuickCheck.ino',
        whenToUse: 'อัปโหลดเป็นไฟล์แรกในวันสอบก่อนเริ่มเขียนโค้ด เพื่อยืนยัน COM Port, I2C Address (OLED/LCD), ขั้ว LED/Buzzer, ปุ่มกด และค่า A0 ใน 30 วินาที',
        gotcha: 'ตั้ง Serial Monitor เป็น 115200 baud; โหมด [D] สำหรับ DHT11 ปิดไว้เป็น 0 โดยค่าเริ่มต้นเพื่อให้คอมไพล์ผ่านแม้ยังไม่ได้ลง DHT.h',
        code: `// Bench_QuickCheck.ino — DTM67-342 IoMT Pre-Flight 30-Second Hardware Diagnostic
// Commands (115200 baud): [H] Help | [I] I2C Scan | [L] LED & Buzzer | [B] Button | [A] ADC A0 | [D] DHT11
#include <Wire.h>

#define CHECK_DHT11 0   // เปลี่ยนเป็น 1 เมื่อติดตั้ง DHT sensor library แล้ว
#if CHECK_DHT11
  #include <DHT.h>
  #define PIN_DHT D5
  DHT dht(PIN_DHT, DHT11);
#endif

const uint8_t PIN_SDA    = D2;
const uint8_t PIN_SCL    = D1;
const uint8_t PIN_RED    = D6;
const uint8_t PIN_GREEN  = D7;
const uint8_t PIN_BUZZER = D0;
const uint8_t PIN_BTN    = D5;
const uint8_t PIN_ADC    = A0;

void printHelp() {
  Serial.println(F("\\n=== DTM67-342 Bench QuickCheck (115200) ==="));
  Serial.println(F("[H] Help  [I] I2C Scan  [L] LED/Buzzer  [B] Button 5s  [A] ADC A0  [D] DHT11"));
}

void scanI2C() {
  Serial.println(F("Scanning I2C (SDA=D2, SCL=D1)..."));
  uint8_t found = 0;
  for (uint8_t addr = 1; addr < 127; addr++) {
    Wire.beginTransmission(addr);
    if (Wire.endTransmission() == 0) {
      Serial.print(F("  Found 0x"));
      if (addr < 16) Serial.print('0');
      Serial.print(addr, HEX);
      if (addr == 0x3C || addr == 0x3D) Serial.print(F(" (OLED SSD1306)"));
      if (addr == 0x27 || addr == 0x3F) Serial.print(F(" (LCD 16x2 PCF8574)"));
      Serial.println();
      found++;
    }
  }
  if (found == 0) Serial.println(F("  No I2C device found! Check D2/D1 & VCC/GND."));
}

void testIO() {
  Serial.println(F("Testing LED_BUILTIN -> RED(D6) -> GREEN(D7) -> BUZZER(D0)..."));
  digitalWrite(LED_BUILTIN, LOW);  delay(250); digitalWrite(LED_BUILTIN, HIGH);
  digitalWrite(PIN_RED, HIGH);     delay(300); digitalWrite(PIN_RED, LOW);
  digitalWrite(PIN_GREEN, HIGH);   delay(300); digitalWrite(PIN_GREEN, LOW);
  digitalWrite(PIN_BUZZER, HIGH);  delay(150); digitalWrite(PIN_BUZZER, LOW);
  Serial.println(F("IO pulse complete."));
}

void testButton() {
  Serial.println(F("Monitoring Button on D5 (INPUT_PULLUP) for 5 seconds..."));
  pinMode(PIN_BTN, INPUT_PULLUP);
  unsigned long t0 = millis();
  int last = -1;
  while (millis() - t0 < 5000) {
    int v = digitalRead(PIN_BTN);
    if (v != last) {
      Serial.println(v == LOW ? F("  BTN = PRESSED (LOW)") : F("  BTN = RELEASED (HIGH)"));
      last = v;
    }
    yield();
  }
}

void testADC() {
  Serial.println(F("Sampling A0 (10 samples, V_FS=3.20V)..."));
  for (int i = 0; i < 10; i++) {
    int raw = analogRead(PIN_ADC);
    float v = raw * 3.20f / 1023.0f;
    Serial.print(F("  #")); Serial.print(i + 1);
    Serial.print(F(" ADC=")); Serial.print(raw);
    Serial.print(F(" V=")); Serial.println(v, 2);
    delay(200);
  }
}

void setup() {
  Serial.begin(115200);
  delay(200);
  pinMode(LED_BUILTIN, OUTPUT); digitalWrite(LED_BUILTIN, HIGH);
  pinMode(PIN_RED, OUTPUT);     digitalWrite(PIN_RED, LOW);
  pinMode(PIN_GREEN, OUTPUT);   digitalWrite(PIN_GREEN, LOW);
  pinMode(PIN_BUZZER, OUTPUT);  digitalWrite(PIN_BUZZER, LOW);
  Wire.begin(PIN_SDA, PIN_SCL);
#if CHECK_DHT11
  dht.begin();
#endif
  printHelp();
}

void loop() {
  if (!Serial.available()) return;
  char c = toupper((char)Serial.read());
  if (c == 'H') printHelp();
  else if (c == 'I') scanI2C();
  else if (c == 'L') testIO();
  else if (c == 'B') testButton();
  else if (c == 'A') testADC();
  else if (c == 'D') {
#if CHECK_DHT11
    float t = dht.readTemperature(), h = dht.readHumidity();
    if (isnan(t) || isnan(h)) Serial.println(F("DHT11 ERROR (NaN)"));
    else { Serial.print(F("DHT11 T=")); Serial.print(t, 1); Serial.print(F("C RH=")); Serial.println(h, 1); }
#else
    Serial.println(F("Set #define CHECK_DHT11 1 after installing DHT library."));
#endif
  }
}`
      },
      {
        id: 'm01_dht11',
        title: 'M01_DHT11_NonBlocking — อ่านอุณหภูมิ-ความชื้น DHT11 แบบไม่บล็อกด้วย millis()',
        category: 'sensors',
        labs: ['Lab 1', 'Lab 5'],
        pins: ['D5 (DATA)', '3V3', 'GND'],
        libraries: ['DHT.h (Adafruit DHT sensor library)'],
        relPath: 'arduino_toolbox/01_Modules/M01_DHT11_NonBlocking/M01_DHT11_NonBlocking.ino',
        whenToUse: 'เมื่อต้องการอ่าน DHT11 ทุก 2500 ms โดยไม่ใช้ delay() เพื่อทำงานร่วมกับ OLED, LED กะพริบ หรือปุ่มกดได้ลื่นไหล',
        gotcha: 'ห้ามอ่านถี่กว่า 2000 ms (Self-heating / NaN) และต้องเช็ก isnan(t) || isnan(h) เสมอ ห้ามแทนค่าเสียด้วย 0',
        code: `// M01_DHT11_NonBlocking.ino — Non-blocking DHT11 reader with isnan() fault guard
#include <DHT.h>

#define PIN_DHT  D5
#define DHT_TYPE DHT11
const unsigned long DHT_INTERVAL_MS = 2500;

DHT dht(PIN_DHT, DHT_TYPE);
unsigned long lastDhtMs = 0;
float lastTempC = NAN, lastHumPct = NAN;
bool dhtValid = false;

void updateDHT(unsigned long now) {
  if (now - lastDhtMs < DHT_INTERVAL_MS) return;
  lastDhtMs = now;
  float t = dht.readTemperature();
  float h = dht.readHumidity();
  if (isnan(t) || isnan(h)) {
    dhtValid = false;
    Serial.println(F("SENSOR_ERROR: DHT11 read failed (NaN)"));
    return;
  }
  lastTempC = t;
  lastHumPct = h;
  dhtValid = true;
  Serial.print(F("T_C=")); Serial.print(t, 1);
  Serial.print(F(" RH_pct=")); Serial.println(h, 1);
}

void setup() {
  Serial.begin(115200);
  dht.begin();
}

void loop() {
  updateDHT(millis());
}`
      },
      {
        id: 'm02_button_isr',
        title: 'M02_Button_ISR_Debounce — ปุ่มกด External Interrupt (IRAM_ATTR + 150ms Debounce)',
        category: 'sensors',
        labs: ['Lab 2'],
        pins: ['D5 (หรือ D6/D7 เมื่อใช้คู่ DHT11)', 'GND'],
        libraries: [],
        relPath: 'arduino_toolbox/01_Modules/M02_Button_ISR_Debounce/M02_Button_ISR_Debounce.ino',
        whenToUse: 'เมื่อโจทย์ต้องการตรวจจับการกดปุ่มฉับไว ไม่พลาดแม้ระบบกำลังวาดจอ OLED หรืออ่านเซนเซอร์ (เช่น Nurse Call / ปุ่ม ACK)',
        gotcha: 'ห้ามใช้ขา D0 (ไม่รองรับ Interrupt!), ต้องมี IRAM_ATTR, ห้ามใส่ Serial/delay ใน ISR, และต้องย้ายจาก D5 หากใช้คู่ DHT11',
        code: `// M02_Button_ISR_Debounce.ino — ESP8266 IRAM_ATTR Interrupt + Safe Critical Section + Debounce
const uint8_t PIN_BTN = D5;             // ย้ายเป็น D6 หรือ D7 ถ้าใช้คู่กับ DHT11
const unsigned long DEBOUNCE_MS = 150;

volatile bool btnIrqFlag = false;
unsigned long lastAcceptMs = 0;
unsigned long pressCount = 0;

IRAM_ATTR void onBtnFalling() {
  btnIrqFlag = true;
}

bool consumeButtonEvent(unsigned long now) {
  bool triggered = false;
  noInterrupts();
  if (btnIrqFlag) {
    btnIrqFlag = false;
    triggered = true;
  }
  interrupts();

  if (!triggered) return false;
  if (now - lastAcceptMs < DEBOUNCE_MS) return false;
  if (digitalRead(PIN_BTN) != LOW) return false;
  lastAcceptMs = now;
  return true;
}

void setup() {
  Serial.begin(115200);
  pinMode(PIN_BTN, INPUT_PULLUP);
  attachInterrupt(digitalPinToInterrupt(PIN_BTN), onBtnFalling, FALLING);
  Serial.println(F("M02 Ready: press button"));
}

void loop() {
  unsigned long now = millis();
  if (consumeButtonEvent(now)) {
    pressCount++;
    Serial.print(F("BTN_EVENT #")); Serial.print(pressCount);
    Serial.print(F(" at ")); Serial.print(now); Serial.println(F(" ms"));
  }
}`
      },
      {
        id: 'm03_led_buzzer',
        title: 'M03_LED_Buzzer_NonBlocking — คุม LED แดง/เขียว & Active Buzzer แบบ Non-Blocking',
        category: 'outputs',
        labs: ['Lab 2', 'Lab 5'],
        pins: ['D6 (Red LED + 330Ω)', 'D7 (Green LED + 330Ω)', 'D0 (Active Buzzer)'],
        libraries: [],
        relPath: 'arduino_toolbox/01_Modules/M03_LED_Buzzer_NonBlocking/M03_LED_Buzzer_NonBlocking.ino',
        whenToUse: 'เมื่อต้องการควบคุมไฟ NORMAL / ALERT / SENSOR_ERROR พร้อมจังหวะเสียง Buzzer โดยไม่หยุดการทำงานของ loop()',
        gotcha: 'โมดูล Buzzer 3 ขาบางรุ่นทำงานแบบ Active-LOW — แค่แก้ BUZZER_ACTIVE_LOW เป็น 1 โดยไม่ต้องรื้อโค้ดทั้งไฟล์',
        code: `// M03_LED_Buzzer_NonBlocking.ino — Non-blocking Alert LEDs & Buzzer (Active-HIGH / Active-LOW safe)
const uint8_t PIN_RED    = D6;
const uint8_t PIN_GREEN  = D7;
const uint8_t PIN_BUZZER = D0;

#define BUZZER_ACTIVE_LOW 0  // ตั้งเป็น 1 ถ้าโมดูล Buzzer 3 ขาดังตอน LOW

enum IndicatorMode { IND_NORMAL, IND_ALERT, IND_ERROR };

void setBuzzer(bool on) {
#if BUZZER_ACTIVE_LOW
  digitalWrite(PIN_BUZZER, on ? LOW : HIGH);
#else
  digitalWrite(PIN_BUZZER, on ? HIGH : LOW);
#endif
}

void updateIndicators(IndicatorMode mode, unsigned long now) {
  if (mode == IND_NORMAL) {
    digitalWrite(PIN_GREEN, HIGH);
    digitalWrite(PIN_RED, LOW);
    setBuzzer(false);
  } else if (mode == IND_ALERT) {
    digitalWrite(PIN_GREEN, LOW);
    digitalWrite(PIN_RED, HIGH);
    bool beep = (now % 2000UL) < 150UL;  // ดัง 150 ms ทุก 2 วินาที
    setBuzzer(beep);
  } else {
    digitalWrite(PIN_GREEN, LOW);
    bool blink = ((now / 400UL) % 2UL) == 0UL; // แดงกะพริบ 400 ms
    digitalWrite(PIN_RED, blink ? HIGH : LOW);
    setBuzzer(false); // Fail-safe: เงียบเมื่อเซนเซอร์เสีย
  }
}

void setup() {
  pinMode(PIN_RED, OUTPUT);
  pinMode(PIN_GREEN, OUTPUT);
  pinMode(PIN_BUZZER, OUTPUT);
  setBuzzer(false);
}

void loop() {
  updateIndicators(IND_NORMAL, millis());
}`
      },
      {
        id: 'm04_adc_ma',
        title: 'M04_ADC_MovingAverage — อ่าน A0 + แปลงแรงดัน + LightIndex % + Circular Buffer MA',
        category: 'sensors',
        labs: ['Lab 3', 'Lab 4.3', 'Lab 4.4'],
        pins: ['A0 (Voltage Divider R1 1kΩ + R2 10kΩ)'],
        libraries: [],
        relPath: 'arduino_toolbox/01_Modules/M04_ADC_MovingAverage/M04_ADC_MovingAverage.ino',
        whenToUse: 'เมื่ออ่าน LDR หรือ VR 5kΩ ผ่าน A0 และต้องการกรองสัญญาณรบกวนให้เรียบพร้อมปรับเทียบ Dark/Bright 2 จุด',
        gotcha: 'สูตร (adc - dark) / (bright - dark) ใช้ได้ทั้งโมดูลที่ ADC เพิ่มหรือลดเมื่อสว่าง; ต้องจำกัดช่วง constrain 0..100%',
        code: `// M04_ADC_MovingAverage.ino — Circular Buffer Moving Average + 2-Point Calibration
const uint8_t PIN_ADC = A0;
const float ADC_FS_V  = 3.20f;
const uint8_t MA_WIN  = 10;     // 10 = เรียบมาก(ช้า) | 3 = ไวกว่า
const unsigned long SAMPLE_MS = 500;

int adcDark = 100, adcBright = 700;
float maBuf[MA_WIN];
uint8_t maIdx = 0, maCount = 0;
float maSum = 0.0f;
unsigned long lastSampleMs = 0;

float calcLightPct(int raw) {
  int span = adcBright - adcDark;
  if (abs(span) < 20) return -1.0f;
  float pct = 100.0f * (float)(raw - adcDark) / (float)span;
  return constrain(pct, 0.0f, 100.0f);
}

float pushMA(float v) {
  if (maCount == MA_WIN) maSum -= maBuf[maIdx];
  else maCount++;
  maBuf[maIdx] = v;
  maSum += v;
  maIdx = (maIdx + 1) % MA_WIN;
  return maSum / (float)maCount;
}

void setup() { Serial.begin(115200); }

void loop() {
  unsigned long now = millis();
  if (now - lastSampleMs < SAMPLE_MS) return;
  lastSampleMs = now;
  int raw = analogRead(PIN_ADC);
  float volt = raw * ADC_FS_V / 1023.0f;
  float rawPct = calcLightPct(raw);
  float smoothPct = (rawPct >= 0.0f) ? pushMA(rawPct) : -1.0f;
  Serial.print(F("Raw_pct:")); Serial.print(rawPct, 1);
  Serial.print(F("\\tSmoothed_pct:")); Serial.print(smoothPct, 1);
  Serial.print(F("\\tV:")); Serial.println(volt, 2);
}`
      },
      {
        id: 'm05_oled_layout',
        title: 'M05_OLED_SSD1306_Layout — เทมเพลตหน้าจอ OLED 128×64 (Header / Body / Status)',
        category: 'outputs',
        labs: ['Lab 4', 'Lab 5'],
        pins: ['D2 (SDA)', 'D1 (SCL)', '3V3', 'GND'],
        libraries: ['Wire.h', 'Adafruit_GFX.h', 'Adafruit_SSD1306.h'],
        relPath: 'arduino_toolbox/01_Modules/M05_OLED_SSD1306_Layout/M05_OLED_SSD1306_Layout.ino',
        whenToUse: 'เมื่อต้องการแสดงผลค่าเซนเซอร์และสถานะแจ้งเตือนบน OLED SSD1306 128×64 แบบอ่านง่ายไม่กระพริบ (รีเฟรชทุก 500 ms)',
        gotcha: 'ต้องเรียก Wire.begin(D2, D1) ก่อน display.begin(...) และอย่าลืมเรียก display.display() ท้ายฟังก์ชันวาดจอ!',
        code: `// M05_OLED_SSD1306_Layout.ino — Clean 128x64 OLED Clinical Dashboard Layout
#include <Wire.h>
#include <Adafruit_GFX.h>
#include <Adafruit_SSD1306.h>

const uint8_t OLED_ADDR = 0x3C;  // เช็กด้วย I2C Scanner (0x3C หรือ 0x3D)
Adafruit_SSD1306 display(128, 64, &Wire, -1);

void drawOLED(const char* title, const char* line1, const char* line2, const char* status) {
  display.clearDisplay();
  display.setTextColor(SSD1306_WHITE);
  display.setTextSize(1);
  display.setCursor(0, 0);   display.println(title);
  display.drawLine(0, 10, 127, 10, SSD1306_WHITE);
  display.setCursor(0, 16);  display.println(line1);
  display.setCursor(0, 28);  display.println(line2);
  display.setCursor(0, 42);  display.print(F("Status: ")); display.println(status);
  display.setCursor(0, 55);  display.println(F("DTM67-342 DEMO ONLY"));
  display.display();
}

void setup() {
  Serial.begin(115200);
  Wire.begin(D2, D1);
  if (!display.begin(SSD1306_SWITCHCAPVCC, OLED_ADDR)) {
    Serial.println(F("OLED init failed!"));
    while (true) { delay(500); }
  }
  drawOLED("IoMT MONITOR", "Temp: 26.4 C", "RH  : 58.0 %", "NORMAL");
}

void loop() {}`
      },
      {
        id: 'm06_lcd_layout',
        title: 'M06_LCD16x2_I2C_Layout — แสดงผล LCD 16×2 พร้อม Bar Graph 8 ช่อง',
        category: 'outputs',
        labs: ['Lab 4.4'],
        pins: ['D2 (SDA)', 'D1 (SCL)', '5V via HW-228 + Common GND'],
        libraries: ['Wire.h', 'LiquidCrystal_I2C.h (Martin Kubovčík / Frank de Brabander)'],
        relPath: 'arduino_toolbox/01_Modules/M06_LCD16x2_I2C_Layout/M06_LCD16x2_I2C_Layout.ino',
        whenToUse: 'เมื่อโจทย์ใช้จอ LCD 16×2 I2C แสดงค่าแรงดัน/เซนเซอร์พร้อมแถบกราฟ 8 ช่องโดยไม่ให้ตัวอักษรเก่าค้างบนจอ',
        gotcha: 'LCD ใช้ไฟ 5V จาก HW-228 ชุดพินซ้าย + ต้องต่อ Common GND กับ NodeMCU; ถ้าจอว่างให้หมุนปุ่ม Contrast สีฟ้าด้านหลัง',
        code: `// M06_LCD16x2_I2C_Layout.ino — LCD 16x2 + 8-Block Bar Graph (Requires HW-228 5V + Common GND!)
#include <Wire.h>
#include <LiquidCrystal_I2C.h>

const uint8_t LCD_ADDR = 0x27;  // เช็กด้วย I2C Scanner (0x27 หรือ 0x3F)
LiquidCrystal_I2C lcd(LCD_ADDR, 16, 2);

void renderLCD(float volt, const char* state, uint8_t bars) {
  char row0[17], row1[17];
  snprintf(row0, sizeof(row0), "A0:%4.2fV %-7s", volt, state);
  memset(row1, ' ', 16); row1[16] = '\\0';
  memcpy(row1, "BAR:[", 5);
  for (uint8_t i = 0; i < 8; i++) row1[5 + i] = (i < bars) ? (char)255 : '-';
  row1[13] = ']';
  lcd.setCursor(0, 0); lcd.print(row0);
  lcd.setCursor(0, 1); lcd.print(row1);
}

void setup() {
  Wire.begin(D2, D1);
  lcd.init();
  lcd.backlight();
  renderLCD(1.50f, "NORMAL", 4);
}

void loop() {}`
      },
      {
        id: 'm07_hysteresis_fsm',
        title: 'M07_Hysteresis_FSM — ระบบตัดสินใจ Hysteresis + 5-State FSM & Event Transition Log',
        category: 'logic',
        labs: ['Lab 5'],
        pins: ['Software Logic (0 pins)'],
        libraries: [],
        relPath: 'arduino_toolbox/01_Modules/M07_Hysteresis_FSM/M07_Hysteresis_FSM.ino',
        whenToUse: 'เมื่อโจทย์มีเงื่อนไข Dual Threshold (T_ON/T_OFF, H_ON/H_OFF) ป้องกัน Alarm Chattering และต้องรายงานเฉพาะตอนเปลี่ยนสถานะ',
        gotcha: 'ตอนเซนเซอร์เสีย (valid == false) ต้องเคลียร์/ข้ามไป SENSOR_ERROR ทันที ห้ามแสดง NORMAL',
        code: `// M07_Hysteresis_FSM.ino — Dual-Threshold Hysteresis & 5-State Clinical Alert FSM
const float T_ON  = 30.0f, T_OFF = 29.0f;
const float H_ON  = 70.0f, H_OFF = 65.0f;

enum SystemState { ST_NORMAL, ST_TEMP_ALERT, ST_HUMID_ALERT, ST_BOTH_ALERT, ST_SENSOR_ERROR };

bool tempAlarm = false, humAlarm = false;
SystemState currentState = ST_NORMAL;

const char* stateName(SystemState s) {
  switch (s) {
    case ST_NORMAL:       return "NORMAL";
    case ST_TEMP_ALERT:   return "TEMP_ALERT";
    case ST_HUMID_ALERT:  return "HUMID_ALERT";
    case ST_BOTH_ALERT:   return "BOTH_ALERT";
    default:              return "SENSOR_ERROR";
  }
}

SystemState evaluateFSM(bool valid, float t, float h) {
  SystemState next;
  if (!valid || isnan(t) || isnan(h)) {
    next = ST_SENSOR_ERROR;
  } else {
    if (!tempAlarm && t >= T_ON)  tempAlarm = true;
    else if (tempAlarm && t <= T_OFF) tempAlarm = false;

    if (!humAlarm && h >= H_ON)   humAlarm = true;
    else if (humAlarm && h <= H_OFF) humAlarm = false;

    if (tempAlarm && humAlarm) next = ST_BOTH_ALERT;
    else if (tempAlarm)        next = ST_TEMP_ALERT;
    else if (humAlarm)         next = ST_HUMID_ALERT;
    else                       next = ST_NORMAL;
  }
  if (next != currentState) {
    Serial.print(F("EVENT: ")); Serial.print(stateName(currentState));
    Serial.print(F(" -> "));   Serial.println(stateName(next));
    currentState = next;
  }
  return currentState;
}

void setup() { Serial.begin(115200); }
void loop() {}`
      },
      {
        id: 'm08_serial_parser',
        title: 'M08_Serial_Command_Parser — ตัวรับคำสั่ง Serial Non-Blocking (S/N/T/H/E/C/F/A/D/B/R)',
        category: 'logic',
        labs: ['Lab 2.3', 'Lab 4.3', 'Lab 5.3'],
        pins: ['USB Serial (115200 baud)'],
        libraries: [],
        relPath: 'arduino_toolbox/01_Modules/M08_Serial_Command_Parser/M08_Serial_Command_Parser.ino',
        whenToUse: 'เมื่อโจทย์กำหนดให้รับคำสั่งผ่าน Serial Monitor (เช่น A/S ของ Nurse Call, D/B/R ปรับเทียบแสง, N/T/H/E/C/F/S จำลอง Test Cases)',
        gotcha: 'ข้ามตัวอักษร \\r และ \\n เสมอเพื่อไม่ให้ติดปัญหา Line Ending (Newline / Both NL & CR) ใน Serial Monitor',
        code: `// M08_Serial_Command_Parser.ino — Non-blocking single-char Serial Command Dispatcher
void handleCommand(char cmd) {
  switch (cmd) {
    case 'S': Serial.println(F("CMD [S]: Status / Live Sensor")); break;
    case 'A': Serial.println(F("CMD [A]: Acknowledge Alert (ACK)")); break;
    case 'N': Serial.println(F("CMD [N]: Sim NORMAL (26C, 55%)")); break;
    case 'T': Serial.println(F("CMD [T]: Sim TEMP_ALERT (32C)")); break;
    case 'H': Serial.println(F("CMD [H]: Sim HUMID_ALERT (75%)")); break;
    case 'E': Serial.println(F("CMD [E]: Sim Hysteresis Deadband (29.5C, 68%)")); break;
    case 'C': Serial.println(F("CMD [C]: Sim Clear/Safe (28C, 60%)")); break;
    case 'F': Serial.println(F("CMD [F]: Sim SENSOR_ERROR (NaN)")); break;
    case 'D': Serial.println(F("CMD [D]: Calibrate DARK")); break;
    case 'B': Serial.println(F("CMD [B]: Calibrate BRIGHT")); break;
    case 'R': Serial.println(F("CMD [R]: Reset Calibration")); break;
    default:  Serial.print(F("Unknown CMD: ")); Serial.println(cmd); break;
  }
}

void pollSerialCommands() {
  while (Serial.available() > 0) {
    char c = (char)Serial.read();
    if (c == '\\r' || c == '\\n' || c == ' ') continue;
    handleCommand(toupper(c));
  }
}

void setup() { Serial.begin(115200); }
void loop() { pollSerialCommands(); }`
      },
      {
        id: 'exam_starter_template',
        title: 'Exam_Starter_Template — โครงโค้ดเริ่มสอบรวมทุกโมดูล + Compile-Time Pin Collision Guard',
        category: 'starter',
        labs: ['Lab 1', 'Lab 2', 'Lab 3', 'Lab 4', 'Lab 5'],
        pins: ['D5 (DHT/Btn — มี Guard กันชน!)', 'D6 (Red)', 'D7 (Green)', 'D0 (Buzzer)', 'D2/D1 (I2C)', 'A0 (ADC)'],
        libraries: ['Wire.h', 'Adafruit_GFX.h', 'Adafruit_SSD1306.h', 'DHT.h (เมื่อเปิด USE_DHT11 1)'],
        relPath: 'arduino_toolbox/02_Exam_Starter_Template/Exam_Starter_Template/Exam_Starter_Template.ino',
        whenToUse: 'ใช้เป็นจุดตั้งต้นเวลาทำข้อสอบปฏิบัติที่ผสมหลายแลปเข้าด้วยกัน แค่เปิด/ปิดสวิตช์ #define USE_... ด้านบนสุด',
        gotcha: 'มี #error Pin Collision Guard ในตัว! ถ้าเปิดทั้ง USE_DHT11 และ USE_BUTTON_ISR โดยไม่ย้าย PIN_BTN ออกจาก D5 คอมไพเลอร์จะแจ้งเตือนทันทีก่อนอัปโหลด',
        code: `// Exam_Starter_Template.ino — Master Exam Starter with Compile-Time Pin Collision Guard
// เปิด/ปิดฟีเจอร์ตามโจทย์สอบ (0 = ปิด, 1 = เปิด)
#define USE_DHT11       0
#define USE_LDR_MA      1
#define USE_BUTTON_ISR  1
#define USE_OLED        1
#define USE_ALERT_IO    1
#define USE_HYSTERESIS  1
#define USE_SERIAL_CMD  1

// ===== UNIFIED DTM67-342 PIN MAP =====
#define PIN_DHT     D5
#define PIN_BTN     D5   // ถ้าเปิด USE_DHT11=1 ให้ย้าย PIN_BTN ไปขาว่าง (เช่น D3 หรือย้าย LED)
#define PIN_RED     D6
#define PIN_GREEN   D7
#define PIN_BUZZER  D0
#define PIN_SDA     D2
#define PIN_SCL     D1
#define PIN_ADC     A0

// ===== COMPILE-TIME PIN COLLISION GUARD =====
#if USE_DHT11 && USE_BUTTON_ISR && (PIN_DHT == PIN_BTN)
  #error "PIN COLLISION: PIN_DHT and PIN_BTN share the same pin (default D5)! Move PIN_BTN or PIN_DHT."
#endif
#if USE_BUTTON_ISR && (PIN_BTN == D0)
  #error "INVALID PIN: D0 (GPIO16) on ESP8266 does NOT support attachInterrupt()!"
#endif

// ดูฉบับเต็มที่ผ่านการ Compile-Verify 100% ได้จาก arduino_toolbox/02_Exam_Starter_Template/Exam_Starter_Template/Exam_Starter_Template.ino`
      },
      {
        id: 'm09_ultrasonic_hcsr04',
        title: 'M09_Ultrasonic_HCSR04 — วัดระยะอัลตราโซนิกพร้อมตรวจ NO_ECHO (Lab 6.1 & 6.4)',
        category: 'sensors',
        labs: ['Lab 6'],
        pins: ['D5 (TRIG)', 'D6 (ECHO 3.0V ผ่าน 2.2kΩ/3.3kΩ)', 'VV (5V)', 'GND'],
        libraries: ['ESP8266 Core (Built-in)'],
        relPath: 'arduino_toolbox/01_Modules/M09_Ultrasonic_HCSR04/M09_Ultrasonic_HCSR04.ino',
        whenToUse: 'ใช้ตรวจวัดระยะวัตถุ (2–400 cm) แบบ Non-blocking interval ทุก 250 ms พร้อมเช็กเกณฑ์ใกล้ < 60 cm และแยกกรณี NO_ECHO ออกจากระยะ 0 cm',
        gotcha: 'ห้ามต่อขา ECHO 5V ของ HC-SR04 เข้า D6 ตรง ๆ ต้องผ่าน Voltage Divider R1=2.2kΩ + R2=3.3kΩ เหลือ 3.0V และถ้า echoUs==0 ต้องรายงาน INVALID/NO_ECHO ห้ามตีเป็น 0 cm!',
        code: `// Synced automatically from arduino_toolbox/01_Modules/M09_Ultrasonic_HCSR04/M09_Ultrasonic_HCSR04.ino`
      },
      {
        id: 'm10_pir_tilt_debounce',
        title: 'M10_PIR_Tilt_Debounce — PIR Warm-up 60s + Tilt Switch Debounce 80ms (Lab 6.2–6.4)',
        category: 'sensors',
        labs: ['Lab 6'],
        pins: ['D7 (PIR OUT 3.3V)', 'D2 (Tilt INPUT_PULLUP)', 'VV (5V)', 'GND'],
        libraries: ['ESP8266 Core (Built-in)'],
        relPath: 'arduino_toolbox/01_Modules/M10_PIR_Tilt_Debounce/M10_PIR_Tilt_Debounce.ino',
        whenToUse: 'ใช้รวมการตรวจจับการเคลื่อนไหวอินฟราเรด (PIR HC-SR501) ที่มีช่วง Warm-up 60s กับ Tilt Switch SW-520D ที่กรอง Switch Bounce 80 ms และรองรับคำสั่ง C จับแนวอ้างอิงใหม่',
        gotcha: 'PIR ต้องรอ Warm-up 60 วินาทีและอาจค้าง HIGH ตาม Time-Delay; Tilt Switch ต้องใช้ INPUT_PULLUP ป้องกันขา Floating และเทียบกับ referenceState',
        code: `// Synced automatically from arduino_toolbox/01_Modules/M10_PIR_Tilt_Debounce/M10_PIR_Tilt_Debounce.ino`
      },
      {
        id: 'm11_future_wifi_mqtt',
        title: 'M11+ (Future Lab 7–10) — แนวทาง Non-Blocking Wi-Fi / HTTP / MQTT สำหรับใบงานอนาคต',
        category: 'future',
        labs: ['Lab 7–10'],
        pins: ['Internal ESP8266 Wi-Fi (0 GPIO pins)'],
        libraries: ['ESP8266WiFi.h (Built-in)', 'PubSubClient.h / ESP8266HTTPClient.h / ESP8266WebServer.h'],
        relPath: 'docs/ADD_NEW_LAB_GUIDE.md',
        whenToUse: 'ใช้เป็นพิมพ์เขียวเมื่ออาจารย์แจก Lab 7–10 (Wi-Fi Station, HTTP REST, MQTT Broker หรือ Web Dashboard)',
        gotcha: 'ESP8266 รองรับเฉพาะ Wi-Fi 2.4 GHz เท่านั้น! ห้ามใช้ while(WiFi.status()!=WL_CONNECTED) ค้างถาวรใน loop() ให้ใช้ Reconnect Timer ด้วย millis() เพื่อไม่ให้หน้าจอ/ปุ่มกดค้าง',
        code: `// M11_WiFi_Reconnect_Skeleton (Blueprint for Lab 7-10)
// 1. ESP8266 รองรับเฉพาะคลื่น 2.4 GHz (ไม่รองรับ 5 GHz)
// 2. ใช้ non-blocking reconnect timer เพื่อไม่ให้หยุดการอ่านเซนเซอร์/แจ้งเตือนเฉพาะที่
#include <ESP8266WiFi.h>

const char* WIFI_SSID = "YOUR_2.4GHZ_SSID";
const char* WIFI_PASS = "YOUR_PASSWORD";
unsigned long lastWifiCheckMs = 0;

void maintainWiFi(unsigned long now) {
  if (WiFi.status() == WL_CONNECTED) return;
  if (now - lastWifiCheckMs < 10000UL) return;
  lastWifiCheckMs = now;
  Serial.println(F("Wi-Fi reconnecting..."));
  WiFi.begin(WIFI_SSID, WIFI_PASS);
}

void setup() {
  Serial.begin(115200);
  WiFi.mode(WIFI_STA);
  WiFi.begin(WIFI_SSID, WIFI_PASS);
}

void loop() {
  maintainWiFi(millis());
  // ใส่ Sensor + Local Alert + MQTT client.loop() ที่นี่แบบ Non-blocking
}`
      }
    ]
  };
})();
