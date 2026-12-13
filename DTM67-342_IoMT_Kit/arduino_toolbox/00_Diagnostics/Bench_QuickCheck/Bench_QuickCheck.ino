/*
 * ============================================================================
 * DTM67-342 Internet of Things for Medical Application (IoMT)
 * Layer A — Bench Pre-Flight Diagnostics: Bench_QuickCheck.ino
 * ============================================================================
 * เครื่องมือเช็กฮาร์ดแวร์ 30 วินาทีหน้าห้องสอบ ผ่าน Serial Monitor (115200 baud)
 *
 * การตั้งค่าใน Arduino IDE 2.x:
 *   - Board          : NodeMCU 1.0 (ESP-12E Module)
 *   - Serial Monitor : 115200 baud (Line ending แบบใดก็ได้)
 *
 * Unified DTM67-342 Pinout:
 *   - D0 (GPIO16) : Active Buzzer (Output เท่านั้น! ห้ามใช้ attachInterrupt)
 *   - D1 (GPIO5)  : I2C SCL (OLED / LCD 16x2)
 *   - D2 (GPIO4)  : I2C SDA (OLED / LCD 16x2)
 *   - D5 (GPIO14) : DHT11 DATA (Lab 1, 5) หรือ Push Button ISR (Lab 2)
 *   - D6 (GPIO12) : Red LED (ผ่าน R 330 Ohm)
 *   - D7 (GPIO13) : Green LED (ผ่าน R 330 Ohm)
 *   - A0 (ADC0)   : LDR / VR 5k ผ่าน Voltage Divider 1k + 10k (สูงสุด 3.00V <= 3.20V)
 *
 * หมายเหตุเรื่อง DHT11:
 *   - ค่าเริ่มต้นตั้ง CHECK_DHT11 เป็น 0 เพื่อให้คอมไพล์ผ่านทันทีแม้ยังไม่ได้ติดตั้งไลบรารี DHT.h
 *   - เมื่อติดตั้ง "DHT sensor library (by Adafruit)" + "Adafruit Unified Sensor" แล้ว
 *     ให้เปลี่ยน #define CHECK_DHT11 0 เป็น 1 เพื่อเปิดเมนู [D] ทดสอบอ่านค่า DHT11 จริง
 * ============================================================================
 */

#include <Wire.h>

// ===================== CONFIGURATION =====================
#define CHECK_DHT11        0   // <-- เปลี่ยนเป็น 1 เมื่อติดตั้ง DHT sensor library (by Adafruit) แล้ว
#define BUZZER_ACTIVE_LOW  0   // <-- 0 = Active-HIGH (ปกติ: + ต่อ D0), 1 = Active-LOW (โมดูล 3 ขาติดเมื่อ LOW)

const uint8_t PIN_BUZZER  = D0;
const uint8_t PIN_I2C_SCL = D1;
const uint8_t PIN_I2C_SDA = D2;
const uint8_t TEST_BTN_PIN = D5;  // เปลี่ยนได้หากย้ายปุ่มไปขาอื่น เช่น D6/D7/D3
const uint8_t TEST_DHT_PIN = D5;
const uint8_t PIN_RED_LED   = D6;
const uint8_t PIN_GREEN_LED = D7;
const uint8_t PIN_ADC       = A0;

const float ADC_FULL_SCALE_V = 3.20f;
const float MAX_A0_SAFE_V    = 3.00f;

#if CHECK_DHT11
  #include <DHT.h>
  #define DHT_TYPE DHT11
  DHT dht(TEST_DHT_PIN, DHT_TYPE);
#endif

// ===================== HELPERS =====================
void buzzerWrite(bool on) {
#if BUZZER_ACTIVE_LOW
  digitalWrite(PIN_BUZZER, on ? LOW : HIGH);
#else
  digitalWrite(PIN_BUZZER, on ? HIGH : LOW);
#endif
}

void builtinLedWrite(bool on) {
  // LED_BUILTIN บน NodeMCU (GPIO2) เป็น Active-LOW (LOW = ติด, HIGH = ดับ)
  digitalWrite(LED_BUILTIN, on ? LOW : HIGH);
}

void printMenu() {
  Serial.println();
  Serial.println(F("============================================================"));
  Serial.println(F("  DTM67-342 IoMT | Bench QuickCheck (30-Second Pre-Flight)"));
  Serial.println(F("============================================================"));
  Serial.println(F("  [H] Help  - แสดงเมนูคำสั่งนี้"));
  Serial.println(F("  [I] I2C   - สแกนหา Address บน D2(SDA)/D1(SCL) [OLED/LCD]"));
  Serial.println(F("  [L] IO    - ทดสอบไฟ LED_BUILTIN, RED(D6), GREEN(D7), BUZZER(D0)"));
  Serial.println(F("  [B] BTN   - มอนิเตอร์ปุ่มกด INPUT_PULLUP (ขา D5) นาน 5 วินาที"));
  Serial.println(F("  [A] ADC   - อ่านค่า Analog A0 จำนวน 10 ครั้ง (Raw + Voltage)"));
  Serial.print(F("  [D] DHT11 - อ่านอุณหภูมิ/ความชื้น (CHECK_DHT11="));
  Serial.print(CHECK_DHT11);
  Serial.println(F(")"));
  Serial.println(F("------------------------------------------------------------"));
  Serial.println(F("พิมพ์ตัวอักษรคำสั่ง (H/I/L/B/A/D) แล้วกด Enter:"));
}

// ===================== [I] I2C SCANNER =====================
void runI2CScanner() {
  Serial.println(F("\n[I] Scanning I2C bus (SDA=D2/GPIO4, SCL=D1/GPIO5, 100kHz)..."));
  Wire.begin(PIN_I2C_SDA, PIN_I2C_SCL);
  Wire.setClock(100000);

  uint8_t found = 0;
  for (uint8_t addr = 0x08; addr <= 0x77; addr++) {
    Wire.beginTransmission(addr);
    uint8_t err = Wire.endTransmission();

    if (err == 0) {
      Serial.print(F("  -> Found I2C device at 0x"));
      if (addr < 0x10) Serial.print('0');
      Serial.print(addr, HEX);

      if (addr == 0x3C || addr == 0x3D) {
        Serial.println(F("  [OLED SSD1306]"));
      } else if (addr == 0x27 || addr == 0x3F) {
        Serial.println(F("  [LCD 16x2 I2C (PCF8574)]"));
      } else if (addr == 0x68 || addr == 0x69) {
        Serial.println(F("  [MPU6050 / RTC]"));
      } else {
        Serial.println(F("  [Unknown I2C device]"));
      }
      found++;
    } else if (err == 4) {
      Serial.print(F("  -> Unknown bus error at 0x"));
      if (addr < 0x10) Serial.print('0');
      Serial.println(addr, HEX);
    }
    yield();
  }

  if (found == 0) {
    Serial.println(F("  !! No I2C device found."));
    Serial.println(F("     ตรวจ: 1) สาย SDA->D2, SCL->D1 สลับกันหรือไม่"));
    Serial.println(F("           2) ไฟเลี้ยง (OLED=3V3, LCD=5V HW-228) + Common GND"));
  } else {
    Serial.print(F("  Total I2C devices found: "));
    Serial.println(found);
  }
}

// ===================== [L] LED & BUZZER PULSE TEST =====================
void pulseOutput(const __FlashStringHelper* label, uint8_t pin, bool activeLow, unsigned long durationMs) {
  Serial.print(F("  -> Testing "));
  Serial.println(label);
  digitalWrite(pin, activeLow ? LOW : HIGH);
  unsigned long startMs = millis();
  while (millis() - startMs < durationMs) {
    yield();
  }
  digitalWrite(pin, activeLow ? HIGH : LOW);
  startMs = millis();
  while (millis() - startMs < 200UL) {
    yield();
  }
}

void runIoPulseTest() {
  Serial.println(F("\n[L] Sequential Output Pulse Test..."));
  pulseOutput(F("LED_BUILTIN (GPIO2, Active-LOW)"), LED_BUILTIN, true, 500UL);
  pulseOutput(F("RED_LED (D6 / GPIO12, via 330 Ohm)"), PIN_RED_LED, false, 500UL);
  pulseOutput(F("GREEN_LED (D7 / GPIO13, via 330 Ohm)"), PIN_GREEN_LED, false, 500UL);

  Serial.print(F("  -> Testing BUZZER (D0 / GPIO16, "));
  Serial.print(BUZZER_ACTIVE_LOW ? F("Active-LOW") : F("Active-HIGH"));
  Serial.println(F(") — short 200ms beep"));
  buzzerWrite(true);
  unsigned long startMs = millis();
  while (millis() - startMs < 200UL) {
    yield();
  }
  buzzerWrite(false);

  Serial.println(F("  [OK] Output test finished. All outputs returned to OFF."));
}

// ===================== [B] LIVE BUTTON MONITOR (5 SECONDS) =====================
void runButtonMonitor() {
  Serial.print(F("\n[B] Live Button Monitor on pin GPIO"));
  Serial.print(TEST_BTN_PIN);
  Serial.println(F(" (INPUT_PULLUP) for 5 seconds..."));
  Serial.println(F("    กดปุ่มซ้ำๆ เพื่อดูการเปลี่ยนสถานะ (LOW=PRESSED, HIGH=RELEASED)"));

  pinMode(TEST_BTN_PIN, INPUT_PULLUP);
  int lastStable = digitalRead(TEST_BTN_PIN);
  unsigned long lastChangeMs = millis();
  unsigned long pressCount = 0;

  Serial.print(F("    Initial state: "));
  Serial.println(lastStable == LOW ? F("LOW (PRESSED / ช็อตลงกราวด์?)") : F("HIGH (RELEASED / ปกติ)"));

  unsigned long startMs = millis();
  while (millis() - startMs < 5000UL) {
    int reading = digitalRead(TEST_BTN_PIN);
    unsigned long now = millis();
    if (reading != lastStable && (now - lastChangeMs >= 50UL)) {
      lastStable = reading;
      lastChangeMs = now;
      if (reading == LOW) {
        pressCount++;
        Serial.print(F("    ["));
        Serial.print(now - startMs);
        Serial.print(F(" ms] PRESSED  (count="));
        Serial.print(pressCount);
        Serial.println(F(")"));
      } else {
        Serial.print(F("    ["));
        Serial.print(now - startMs);
        Serial.println(F(" ms] RELEASED"));
      }
    }
    yield();
  }

  Serial.print(F("  [OK] Button test ended. Total presses detected: "));
  Serial.println(pressCount);
}

// ===================== [A] ANALOG A0 MONITOR (10 SAMPLES) =====================
void runAnalogMonitor() {
  Serial.println(F("\n[A] Reading Analog A0 (10 samples, 250ms interval)..."));
  Serial.println(F("    Formula: V_A0 = ADC * 3.20 / 1023.0  (Voltage Divider 1k+10k max ~3.00V)"));

  for (int i = 1; i <= 10; i++) {
    int adc = analogRead(PIN_ADC);
    float voltage = adc * ADC_FULL_SCALE_V / 1023.0f;
    float levelPct = constrain((voltage / MAX_A0_SAFE_V) * 100.0f, 0.0f, 100.0f);

    Serial.print(F("  Sample "));
    if (i < 10) Serial.print(' ');
    Serial.print(i);
    Serial.print(F("/10 | Raw ADC="));
    Serial.print(adc);
    Serial.print(F(" | V_A0="));
    Serial.print(voltage, 3);
    Serial.print(F(" V | Est.Level="));
    Serial.print(levelPct, 1);
    Serial.print(F("%"));
    if (voltage > 3.10f) {
      Serial.print(F("  [WARN: ใกล้เกิน 3.20V ตรวจ Voltage Divider!]"));
    }
    Serial.println();

    unsigned long waitStart = millis();
    while (millis() - waitStart < 250UL) {
      yield();
    }
  }
  Serial.println(F("  [OK] Analog monitor finished."));
}

// ===================== [D] DHT11 QUICK READ =====================
void runDhtQuickCheck() {
  Serial.println(F("\n[D] DHT11 Quick Read Test..."));
#if CHECK_DHT11
  dht.begin();
  Serial.println(F("    Waiting 2.1s for DHT11 sampling window..."));
  unsigned long waitStart = millis();
  while (millis() - waitStart < 2100UL) {
    yield();
  }

  float h = dht.readHumidity();
  float t = dht.readTemperature();

  if (isnan(h) || isnan(t) || h < 0.0f || h > 100.0f) {
    Serial.println(F("  !! ERROR: DHT11 read failed (NaN / out-of-range)."));
    Serial.println(F("     ตรวจ: 1) ขา DATA ต่อที่ D5 (GPIO14) หรือไม่"));
    Serial.println(F("           2) ตรวจลำดับขา VCC/DATA/GND บนบอร์ด DHT11 จริง"));
    Serial.println(F("           3) ถอด USB ก่อนขยับสาย DATA แล้วเสียบใหม่"));
  } else {
    Serial.print(F("  [OK] Temp = "));
    Serial.print(t, 1);
    Serial.print(F(" C | Humidity = "));
    Serial.print(h, 1);
    Serial.println(F(" %RH"));
  }
#else
  Serial.println(F("  [INFO] โหมด DHT11 ถูกปิดไว้ (CHECK_DHT11 = 0) เพื่อให้คอมไพล์ได้ทันทีโดยไม่ต้องมี DHT.h"));
  Serial.println(F("  วิธีเปิดใช้งาน:"));
  Serial.println(F("    1) ติดตั้ง Library: 'DHT sensor library' (by Adafruit) + 'Adafruit Unified Sensor'"));
  Serial.println(F("    2) แก้บรรทัดด้านบนเป็น: #define CHECK_DHT11 1"));
  Serial.println(F("    3) อัปโหลดใหม่แล้วพิมพ์ D"));
#endif
}

// ===================== SETUP & LOOP =====================
void setup() {
  // ปิด Buzzer และ LED ทั้งหมดทันทีตั้งแต่เริ่มบูต
  buzzerWrite(false);
  pinMode(PIN_BUZZER, OUTPUT);

  builtinLedWrite(false);
  pinMode(LED_BUILTIN, OUTPUT);

  digitalWrite(PIN_RED_LED, LOW);
  pinMode(PIN_RED_LED, OUTPUT);

  digitalWrite(PIN_GREEN_LED, LOW);
  pinMode(PIN_GREEN_LED, OUTPUT);

  Serial.begin(115200);
  delay(300);

  Wire.begin(PIN_I2C_SDA, PIN_I2C_SCL);
  Wire.setClock(100000);

  printMenu();
}

void loop() {
  if (Serial.available() > 0) {
    char cmd = (char)toupper(Serial.read());
    if (cmd == '\r' || cmd == '\n' || cmd == ' ') {
      return;
    }

    switch (cmd) {
      case 'H':
        printMenu();
        break;
      case 'I':
        runI2CScanner();
        break;
      case 'L':
        runIoPulseTest();
        break;
      case 'B':
        runButtonMonitor();
        break;
      case 'A':
        runAnalogMonitor();
        break;
      case 'D':
        runDhtQuickCheck();
        break;
      default:
        Serial.print(F("[?] Unknown command '"));
        Serial.print(cmd);
        Serial.println(F("'. Press H for help."));
        break;
    }
  }
}
