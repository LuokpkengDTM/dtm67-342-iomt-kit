/*
 * ============================================================================
 * DTM67-342 Internet of Things for Medical Application (IoMT)
 * Layer C — Master Exam Starter Template: Exam_Starter_Template.ino
 * ============================================================================
 * แม่แบบโค้ดพร้อมสอบ (Pure Non-Blocking Arduino Architecture)
 * รวมทุกโมดูลหลักของรายวิชาไว้ในไฟล์เดียว เปิด/ปิดได้ด้วย Feature Switch ด้านบน
 * พร้อมระบบตรวจจับขาชนอัตโนมัติตั้งแต่ตอน Compile (Compile-Time Pin Collision Guard)
 *
 * การตั้งค่าใน Arduino IDE 2.x:
 *   - Board          : NodeMCU 1.0 (ESP-12E Module)
 *   - Serial Monitor : 115200 baud
 *   - Libraries (เปิดตาม Switch ที่ใช้):
 *       * USE_OLED  = 1 -> Adafruit SSD1306 + Adafruit GFX Library (+ Adafruit BusIO)
 *       * USE_DHT11 = 1 -> DHT sensor library (by Adafruit) + Adafruit Unified Sensor
 *
 * Unified DTM67-342 Pinout (ระวัง D5 ชนกันระหว่าง DHT11 กับปุ่มกด!):
 *   - D0 (GPIO16) : Active Buzzer (Output เท่านั้น! ห้ามใช้ attachInterrupt)
 *   - D1 (GPIO5)  : I2C SCL (OLED)
 *   - D2 (GPIO4)  : I2C SDA (OLED)
 *   - D5 (GPIO14) : DHT11 DATA (Lab 1, 5) OR Push Button ISR (Lab 2)
 *                   --> หากเปิด USE_DHT11=1 พร้อม USE_BUTTON_ISR=1 ต้องย้าย PIN_BTN
 *                       ไปขาว่าง เช่น D3 (ห้ามกดค้างตอนบูต) หรือ D6/D7 (ถ้าไม่ใช้ LED)
 *   - D6 (GPIO12) : Red LED (ผ่าน R 330 Ohm)
 *   - D7 (GPIO13) : Green LED (ผ่าน R 330 Ohm)
 *   - A0 (ADC0)   : LDR / VR 5k ผ่าน Voltage Divider 1k + 10k (max 3.00V <= 3.20V)
 *
 * คำสั่ง Serial Monitor (115200 baud):
 *   S = Sensor/Status | N = Normal | T = Temp Alert | H = Humid Alert
 *   E = Edge/Hysteresis | C = Clear | F = Fault | A = ACK/Mute
 *   D = Dark Cal | B = Bright Cal | R = Reset Cal
 * ============================================================================
 */

#include <Arduino.h>
#include <string.h>

// ============================================================================
// 1. FEATURE SWITCHES (เปิด = 1, ปิด = 0)
// ============================================================================
#ifndef USE_DHT11
#define USE_DHT11        0   // เปลี่ยนเป็น 1 เมื่อติดตั้ง DHT.h แล้ว (อย่าลืมย้าย PIN_BTN ออกจาก D5!)
#endif
#ifndef USE_LDR_MA
#define USE_LDR_MA       1   // Analog A0 + Circular Buffer Moving Average + Dark/Bright Cal
#endif
#ifndef USE_BUTTON_ISR
#define USE_BUTTON_ISR   1   // Push Button External Interrupt (IRAM_ATTR + 150ms Debounce)
#endif
#ifndef USE_OLED
#define USE_OLED         1   // OLED SSD1306 128x64 I2C (Wire.begin(D2, D1))
#endif
#ifndef USE_ALERT_IO
#define USE_ALERT_IO     1   // RED LED + GREEN LED + Active Buzzer (Non-Blocking)
#endif
#ifndef USE_HYSTERESIS
#define USE_HYSTERESIS   1   // Hysteresis (T_ON/T_OFF, H_ON/H_OFF) + 5-State FSM + EVENT Log
#endif
#ifndef USE_SERIAL_CMD
#define USE_SERIAL_CMD   1   // Non-Blocking Serial Command Parser (S/N/T/H/E/C/F/A/D/B/R)
#endif

#ifndef BUZZER_ACTIVE_LOW
#define BUZZER_ACTIVE_LOW 0  // 0 = Active-HIGH (ปกติ), 1 = Active-LOW (โมดูล 3 ขาติดเมื่อ LOW)
#endif

// ============================================================================
// 2. UNIFIED PIN CONFIGURATION (DTM67-342)
// ============================================================================
#ifndef PIN_DHT
#define PIN_DHT     D5
#endif
#ifndef PIN_BTN
#define PIN_BTN     D5   // ถ้าเปิด USE_DHT11=1 พร้อม USE_BUTTON_ISR=1 ให้ย้ายเป็น D3 (หรือขาว่าง)
#endif
#ifndef PIN_RED
#define PIN_RED     D6
#endif
#ifndef PIN_GREEN
#define PIN_GREEN   D7
#endif
#ifndef PIN_BUZZER
#define PIN_BUZZER  D0
#endif
#ifndef PIN_SDA
#define PIN_SDA     D2
#endif
#ifndef PIN_SCL
#define PIN_SCL     D1
#endif
#ifndef PIN_ADC
#define PIN_ADC     A0
#endif

// ============================================================================
// 3. COMPILE-TIME PIN COLLISION & SAFETY GUARD
//    (ESP8266 กำหนด D0..D8 เป็น static const uint8_t -> ใช้ static_assert ตรวจค่า GPIO จริง)
// ============================================================================
#if USE_DHT11 && USE_BUTTON_ISR
  static_assert(PIN_DHT != PIN_BTN,
    "PIN COLLISION: PIN_DHT and PIN_BTN share the same pin (default D5)! Move PIN_BTN or PIN_DHT to a free GPIO.");
#endif

#if USE_BUTTON_ISR
  static_assert(PIN_BTN != D0,
    "INVALID PIN: D0 (GPIO16) on ESP8266 does NOT support attachInterrupt()!");
#endif

#if USE_DHT11 && USE_ALERT_IO
  static_assert(PIN_DHT != PIN_RED,    "PIN COLLISION: PIN_DHT conflicts with PIN_RED!");
  static_assert(PIN_DHT != PIN_GREEN,  "PIN COLLISION: PIN_DHT conflicts with PIN_GREEN!");
  static_assert(PIN_DHT != PIN_BUZZER, "PIN COLLISION: PIN_DHT conflicts with PIN_BUZZER!");
#endif

#if USE_DHT11 && USE_OLED
  static_assert(PIN_DHT != PIN_SDA, "PIN COLLISION: PIN_DHT conflicts with I2C PIN_SDA!");
  static_assert(PIN_DHT != PIN_SCL, "PIN COLLISION: PIN_DHT conflicts with I2C PIN_SCL!");
#endif

#if USE_BUTTON_ISR && USE_ALERT_IO
  static_assert(PIN_BTN != PIN_RED,    "PIN COLLISION: PIN_BTN conflicts with PIN_RED!");
  static_assert(PIN_BTN != PIN_GREEN,  "PIN COLLISION: PIN_BTN conflicts with PIN_GREEN!");
  static_assert(PIN_BTN != PIN_BUZZER, "PIN COLLISION: PIN_BTN conflicts with PIN_BUZZER!");
#endif

#if USE_BUTTON_ISR && USE_OLED
  static_assert(PIN_BTN != PIN_SDA, "PIN COLLISION: PIN_BTN conflicts with I2C PIN_SDA!");
  static_assert(PIN_BTN != PIN_SCL, "PIN COLLISION: PIN_BTN conflicts with I2C PIN_SCL!");
#endif

#if USE_ALERT_IO
  static_assert(PIN_RED != PIN_GREEN,  "PIN COLLISION: PIN_RED conflicts with PIN_GREEN!");
  static_assert(PIN_RED != PIN_BUZZER, "PIN COLLISION: PIN_RED conflicts with PIN_BUZZER!");
  static_assert(PIN_GREEN != PIN_BUZZER, "PIN COLLISION: PIN_GREEN conflicts with PIN_BUZZER!");
#endif

#if USE_ALERT_IO && USE_OLED
  static_assert(PIN_RED != PIN_SDA && PIN_RED != PIN_SCL,       "PIN COLLISION: PIN_RED conflicts with I2C bus!");
  static_assert(PIN_GREEN != PIN_SDA && PIN_GREEN != PIN_SCL,   "PIN COLLISION: PIN_GREEN conflicts with I2C bus!");
  static_assert(PIN_BUZZER != PIN_SDA && PIN_BUZZER != PIN_SCL, "PIN COLLISION: PIN_BUZZER conflicts with I2C bus!");
#endif

#if USE_OLED
  static_assert(PIN_SDA != PIN_SCL, "PIN COLLISION: PIN_SDA and PIN_SCL cannot be the same pin!");
#endif

// ============================================================================
// 4. CONDITIONAL LIBRARY INCLUDES & CONSTANTS
// ============================================================================
#if USE_DHT11
  #include <DHT.h>
  #define DHT_TYPE DHT11
  DHT dht(PIN_DHT, DHT_TYPE);
#endif

#if USE_OLED
  #include <Wire.h>
  #include <Adafruit_GFX.h>
  #include <Adafruit_SSD1306.h>
  const uint8_t OLED_ADDR = 0x3C;  // เปลี่ยนเป็น 0x3D หากสแกนเจอ 0x3D
  Adafruit_SSD1306 oled(128, 64, &Wire, -1);
  bool oledReady = false;
#endif

// Non-Blocking Scheduler Intervals
const unsigned long SAMPLE_MS     = 2500UL;  // รอบอ่าน DHT11 / ประเมิน FSM (>= 2500ms สำหรับ DHT11)
const unsigned long ADC_SAMPLE_MS = 500UL;   // รอบอ่าน Analog A0 + Moving Average
const unsigned long UI_MS         = 500UL;   // รอบรีเฟรชจอ OLED
const unsigned long ALERT_MS      = 50UL;    // รอบอัปเดตจังหวะ LED / Buzzer

// Hysteresis Thresholds (Lab 5.3 Standard)
const float T_ON  = 30.0f;
const float T_OFF = 29.0f;
const float H_ON  = 70.0f;
const float H_OFF = 65.0f;

// ============================================================================
// 5. SHARED APPLICATION STATE
// ============================================================================
char opMode = (USE_DHT11 ? 'S' : 'N');  // 'S'=Sensor จริง, 'N'/'T'/'H'/'E'/'C'/'F'=โหมดจำลอง
float envTempC = 25.0f;
float envRhPct = 55.0f;
bool envValid = true;

bool tempAlarm = false;
bool humAlarm = false;
bool alertAcknowledged = false;
char lastStateStr[20] = "BOOT";

unsigned long lastSampleMs = 0;
unsigned long lastAdcMs = 0;
unsigned long lastUiMs = 0;
unsigned long lastAlertMs = 0;

// -------------------- LDR / ADC Moving Average State --------------------
#if USE_LDR_MA
const uint8_t MA_WINDOW = 10;
const float ADC_FULL_SCALE_V = 3.20f;
const int MIN_CAL_SPAN = 20;

int maRing[MA_WINDOW] = {0};
long maSum = 0;
uint8_t maCount = 0;
uint8_t maPos = 0;

int adcDark = 100;
int adcBright = 700;
int lastRawAdc = 0;
float smoothAdc = 0.0f;
float adcVoltageV = 0.0f;
float lightPct = 0.0f;
#endif

// -------------------- Button ISR State --------------------
#if USE_BUTTON_ISR
const unsigned long BTN_DEBOUNCE_MS = 150UL;
volatile bool btnIrqPending = false;
unsigned long btnLastAcceptedMs = 0;
unsigned long btnPressCount = 0;

void IRAM_ATTR onExamButtonISR() {
  btnIrqPending = true;
}
#endif

// ============================================================================
// 6. MODULE FUNCTIONS
// ============================================================================
const char* getFsmStateName() {
  if (!envValid) return "SENSOR_ERROR";
  if (tempAlarm && humAlarm) return "BOTH_ALERT";
  if (tempAlarm) return "TEMP_ALERT";
  if (humAlarm) return "HUMID_ALERT";
  return "NORMAL";
}

bool isAnyAlertActive() {
  return envValid && (tempAlarm || humAlarm);
}

#if USE_ALERT_IO
inline void writeBuzzer(bool on) {
#if BUZZER_ACTIVE_LOW
  digitalWrite(PIN_BUZZER, on ? LOW : HIGH);
#else
  digitalWrite(PIN_BUZZER, on ? HIGH : LOW);
#endif
}

void initAlertIO() {
  writeBuzzer(false);
  pinMode(PIN_BUZZER, OUTPUT);
  digitalWrite(PIN_RED, LOW);
  pinMode(PIN_RED, OUTPUT);
  digitalWrite(PIN_GREEN, HIGH);
  pinMode(PIN_GREEN, OUTPUT);
}

void updateAlertIO(unsigned long now) {
  if (!envValid) {
    // SENSOR_ERROR: แดงกะพริบทุก 400ms, เขียวดับ, Buzzer ปิด
    digitalWrite(PIN_GREEN, LOW);
    digitalWrite(PIN_RED, ((now / 400UL) % 2UL == 0UL) ? HIGH : LOW);
    writeBuzzer(false);
    return;
  }

  if (isAnyAlertActive()) {
    digitalWrite(PIN_GREEN, LOW);
    if (alertAcknowledged) {
      // รับทราบเหตุการณ์แล้ว (ACK): แดงกะพริบช้า 1000ms และเงียบเสียง Buzzer
      digitalWrite(PIN_RED, ((now / 1000UL) % 2UL == 0UL) ? HIGH : LOW);
      writeBuzzer(false);
    } else {
      // แจ้งเตือนปกติ (Lab 5): แดงติดค้าง + Buzzer ดัง 150ms ทุก 2000ms
      digitalWrite(PIN_RED, HIGH);
      writeBuzzer((now % 2000UL) < 150UL);
    }
  } else {
    // NORMAL: เขียวติด, แดงดับ, Buzzer ปิด
    digitalWrite(PIN_GREEN, HIGH);
    digitalWrite(PIN_RED, LOW);
    writeBuzzer(false);
  }
}
#endif

#if USE_LDR_MA
float computeLightPct(float adcVal) {
  if (abs(adcBright - adcDark) < MIN_CAL_SPAN) return 0.0f;
  float pct = (adcVal - adcDark) * 100.0f / (float)(adcBright - adcDark);
  return constrain(pct, 0.0f, 100.0f);
}

void sampleAnalogMA() {
  int raw = analogRead(PIN_ADC);
  if (maCount == MA_WINDOW) {
    maSum -= maRing[maPos];
  } else {
    maCount++;
  }
  maRing[maPos] = raw;
  maSum += raw;
  maPos = (maPos + 1) % MA_WINDOW;

  lastRawAdc = raw;
  smoothAdc = (float)maSum / (float)maCount;
  adcVoltageV = smoothAdc * ADC_FULL_SCALE_V / 1023.0f;
  lightPct = computeLightPct(smoothAdc);
}
#endif

#if USE_HYSTERESIS
void evaluateHysteresisFSM(unsigned long now) {
  bool prevAlert = isAnyAlertActive();

  if (envValid) {
    if (!tempAlarm && envTempC >= T_ON) tempAlarm = true;
    else if (tempAlarm && envTempC <= T_OFF) tempAlarm = false;

    if (!humAlarm && envRhPct >= H_ON) humAlarm = true;
    else if (humAlarm && envRhPct <= H_OFF) humAlarm = false;
  }

  // ถ้ากลับสู่สภาวะปกติ ให้รีเซ็ตสถานะ ACK อัตโนมัติสำหรับเหตุการณ์ครั้งถัดไป
  if (!isAnyAlertActive()) {
    alertAcknowledged = false;
  } else if (!prevAlert && isAnyAlertActive()) {
    alertAcknowledged = false;
  }

  const char* st = getFsmStateName();
  if (strcmp(lastStateStr, st) != 0) {
    Serial.print(F("EVENT at "));
    Serial.print(now);
    Serial.print(F(" ms: "));
    Serial.print(lastStateStr);
    Serial.print(F(" -> "));
    Serial.println(st);

    strncpy(lastStateStr, st, sizeof(lastStateStr) - 1);
    lastStateStr[sizeof(lastStateStr) - 1] = '\0';
  }
}
#endif

void sampleEnvironment(unsigned long now) {
  if (opMode == 'S') {
#if USE_DHT11
    envRhPct = dht.readHumidity();
    envTempC = dht.readTemperature();
    envValid = !isnan(envTempC) && !isnan(envRhPct) &&
               envRhPct >= 0.0f && envRhPct <= 100.0f;
#else
    // กรณีปิด USE_DHT11 ไว้ จะคงค่าล่าสุดในโหมดจำลอง (N) เพื่อให้ระบบรันต่อได้
    envValid = true;
#endif
  } else {
    envValid = (opMode != 'F');
    if (opMode == 'N') { envTempC = 25.0f; envRhPct = 55.0f; }
    else if (opMode == 'T') { envTempC = 32.0f; envRhPct = 55.0f; }
    else if (opMode == 'H') { envTempC = 26.0f; envRhPct = 75.0f; }
    else if (opMode == 'E') { envTempC = 29.5f; envRhPct = 68.0f; }
    else if (opMode == 'C') { envTempC = 28.0f; envRhPct = 60.0f; }
    else if (opMode == 'F') { envTempC = NAN;   envRhPct = NAN;   }
  }

#if USE_HYSTERESIS
  evaluateHysteresisFSM(now);
#else
  tempAlarm = envValid && (envTempC >= T_ON);
  humAlarm  = envValid && (envRhPct >= H_ON);
#endif

  // Telemetry Log (115200 baud)
  Serial.print(F("TELEMETRY mode="));
  Serial.print(opMode);
  Serial.print(F(" T="));
  Serial.print(envTempC, 1);
  Serial.print(F(" RH="));
  Serial.print(envRhPct, 1);
#if USE_LDR_MA
  Serial.print(F(" ADC="));
  Serial.print(smoothAdc, 1);
  Serial.print(F(" Light="));
  Serial.print(lightPct, 1);
  Serial.print(F("%"));
#endif
  Serial.print(F(" State="));
  Serial.print(getFsmStateName());
  if (alertAcknowledged) Serial.print(F(" [ACK]"));
  Serial.println();
}

#if USE_BUTTON_ISR
void handleButtonEvent(unsigned long now) {
  bool pending = false;
  noInterrupts();
  pending = btnIrqPending;
  btnIrqPending = false;
  interrupts();

  if (pending &&
      (now - btnLastAcceptedMs >= BTN_DEBOUNCE_MS) &&
      (digitalRead(PIN_BTN) == LOW)) {
    btnLastAcceptedMs = now;
    btnPressCount++;

    if (isAnyAlertActive() && !alertAcknowledged) {
      alertAcknowledged = true;
      Serial.print(F("BTN_ACK,count="));
      Serial.print(btnPressCount);
      Serial.print(F(",t_ms="));
      Serial.println(now);
    } else {
      Serial.print(F("BTN_PRESS,count="));
      Serial.print(btnPressCount);
      Serial.print(F(",t_ms="));
      Serial.println(now);
    }
  }
}
#endif

#if USE_SERIAL_CMD
void handleSerialCommands(unsigned long now) {
  while (Serial.available() > 0) {
    char raw = (char)Serial.read();
    if (raw == '\r' || raw == '\n' || raw == ' ' || raw == '\t') continue;
    char c = (char)toupper(raw);

    switch (c) {
      case 'S':
      case 'N':
      case 'T':
      case 'H':
      case 'E':
      case 'C':
      case 'F':
        opMode = c;
        lastSampleMs = now - SAMPLE_MS;  // กระตุ้นให้อ่านและประเมินทันที
        Serial.print(F("CMD -> MODE "));
        Serial.println(opMode);
        break;

      case 'A':
        if (isAnyAlertActive()) {
          alertAcknowledged = true;
          Serial.print(F("ACK,state="));
          Serial.print(getFsmStateName());
          Serial.print(F(",t_ms="));
          Serial.println(now);
        } else {
          Serial.println(F("INFO,no_active_alert"));
        }
        break;

#if USE_LDR_MA
      case 'D':
        adcDark = analogRead(PIN_ADC);
        Serial.print(F("CAL -> DARK_ADC="));
        Serial.println(adcDark);
        break;
      case 'B':
        adcBright = analogRead(PIN_ADC);
        Serial.print(F("CAL -> BRIGHT_ADC="));
        Serial.println(adcBright);
        break;
      case 'R':
        adcDark = 100;
        adcBright = 700;
        Serial.println(F("CAL -> RESET (100..700)"));
        break;
#endif

      default:
        Serial.print(F("WARN: Unknown command '"));
        Serial.print(c);
        Serial.println(F("' (use S/N/T/H/E/C/F/A/D/B/R)"));
        break;
    }
  }
}
#endif

#if USE_OLED
void drawOledScreen() {
  if (!oledReady) return;

  oled.clearDisplay();
  oled.setTextColor(SSD1306_WHITE);
  oled.setTextSize(1);

  // Header
  oled.setCursor(0, 0);
  oled.println(F("DTM67-342 IoMT KIT"));
  oled.drawLine(0, 11, 127, 11, SSD1306_WHITE);

  // Body Line 1: Env Temp / RH
  oled.setCursor(0, 16);
  if (envValid) {
    oled.print(F("T:"));
    oled.print(envTempC, 1);
    oled.print(F("C  RH:"));
    oled.print(envRhPct, 0);
    oled.println(F("%"));
  } else {
    oled.println(F("DATA UNAVAILABLE"));
  }

  // Body Line 2: Analog / Light
  oled.setCursor(0, 28);
#if USE_LDR_MA
  oled.print(F("A0:"));
  oled.print(adcVoltageV, 2);
  oled.print(F("V  L:"));
  oled.print(lightPct, 0);
  oled.println(F("%"));
#else
  oled.print(F("Uptime: "));
  oled.print(millis() / 1000UL);
  oled.println(F(" s"));
#endif

  // Status Line
  oled.setCursor(0, 42);
  oled.print(F("ST: "));
  oled.print(getFsmStateName());
  if (alertAcknowledged) oled.print(F("*"));

  // Footer
  oled.setCursor(0, 55);
  oled.print(F("Mode:"));
  oled.print(opMode);
#if USE_BUTTON_ISR
  oled.print(F("  BTN:"));
  oled.print(btnPressCount);
#endif
  oled.display();
}
#endif

// ============================================================================
// 7. SETUP & NON-BLOCKING SCHEDULER LOOP
// ============================================================================
void setup() {
  Serial.begin(115200);
  delay(250);

#if USE_ALERT_IO
  initAlertIO();
#endif

#if USE_DHT11
  dht.begin();
#endif

#if USE_BUTTON_ISR
  pinMode(PIN_BTN, INPUT_PULLUP);
  btnLastAcceptedMs = millis() - BTN_DEBOUNCE_MS;
  attachInterrupt(digitalPinToInterrupt(PIN_BTN), onExamButtonISR, FALLING);
#endif

#if USE_OLED
  Wire.begin(PIN_SDA, PIN_SCL);
  Wire.setClock(100000);
  if (oled.begin(SSD1306_SWITCHCAPVCC, OLED_ADDR)) {
    oledReady = true;
  } else {
    oledReady = false;
    Serial.println(F("WARN: OLED not detected at 0x3C (continuing in Serial-only mode)"));
  }
#endif

  unsigned long now = millis();
  lastSampleMs = now - SAMPLE_MS;
  lastAdcMs = now - ADC_SAMPLE_MS;
  lastUiMs = now - UI_MS;
  lastAlertMs = now;

  Serial.println(F("=== DTM67-342 Exam Starter Template Ready ==="));
  Serial.println(F("Commands: S/N/T/H/E/C/F (Mode) | A (ACK) | D/B/R (LDR Cal)"));
}

void loop() {
  unsigned long now = millis();

  // 1) Instant event inputs (Serial & Button ISR)
#if USE_SERIAL_CMD
  handleSerialCommands(now);
#endif

#if USE_BUTTON_ISR
  handleButtonEvent(now);
#endif

  // 2) Fast Analog A0 Moving Average task (500ms)
#if USE_LDR_MA
  if (now - lastAdcMs >= ADC_SAMPLE_MS) {
    lastAdcMs = now;
    sampleAnalogMA();
  }
#endif

  // 3) Environment Sensor + Hysteresis FSM task (2500ms)
  if (now - lastSampleMs >= SAMPLE_MS) {
    lastSampleMs = now;
    sampleEnvironment(now);
  }

  // 4) Non-Blocking Alert IO task (50ms)
#if USE_ALERT_IO
  if (now - lastAlertMs >= ALERT_MS) {
    lastAlertMs = now;
    updateAlertIO(now);
  }
#endif

  // 5) Non-Blocking OLED UI refresh task (500ms)
#if USE_OLED
  if (now - lastUiMs >= UI_MS) {
    lastUiMs = now;
    drawOledScreen();
  }
#endif
}
