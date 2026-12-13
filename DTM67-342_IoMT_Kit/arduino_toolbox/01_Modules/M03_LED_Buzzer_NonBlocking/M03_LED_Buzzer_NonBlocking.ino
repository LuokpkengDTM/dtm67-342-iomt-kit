/*
 * ============================================================================
 * DTM67-342 IoMT Toolbox — Layer B (Module M03)
 * M03_LED_Buzzer_NonBlocking.ino : ขับ LED แดง/เขียว + Buzzer แบบ Non-Blocking
 * ============================================================================
 * Target Board : NodeMCU 1.0 (ESP-12E Module) | Serial: 115200 baud
 * Libraries    : ไม่ต้องใช้ไลบรารีเสริม
 *
 * Pinout (Unified DTM67-342):
 *   - D6 (GPIO12) -> R 330 Ohm -> RED LED (+)   -> GND (-)
 *   - D7 (GPIO13) -> R 330 Ohm -> GREEN LED (+) -> GND (-)
 *   - D0 (GPIO16) -> Active Buzzer (+)          -> GND (-)
 *
 * รองรับ Buzzer ทั้งสองชนิด (เปลี่ยนแค่ 1 บรรทัด):
 *   - #define BUZZER_ACTIVE_LOW 0 : Buzzer 2 ขาทั่วไป (HIGH = ดัง, LOW = เงียบ)
 *   - #define BUZZER_ACTIVE_LOW 1 : โมดูล Buzzer 3 ขาแบบ Active-LOW (LOW = ดัง, HIGH = เงียบ)
 *
 * โหมดทดสอบผ่าน Serial Monitor (115200 baud):
 *   พิมพ์ 0 = READY       (เขียวติด, แดงดับ, เงียบ)
 *   พิมพ์ 1 = ALERT_BEEP  (แดงติด, เขียวดับ, ดังสั้น 150ms ทุก 2000ms — แบบ Lab 5)
 *   พิมพ์ 2 = FAULT_BLINK (แดงกะพริบ 400ms, เขียวดับ, เงียบ — แบบ Lab 5.3 SENSOR_ERROR)
 *   พิมพ์ 3 = NURSE_CALL  (แดงกะพริบ 500ms, ดังค้าง 1500ms แรกแล้วเงียบ — แบบ Lab 2.3)
 *   พิมพ์ 4 = ACK_SILENCE (แดงกะพริบช้า 1000ms, ปิดเสียง Buzzer)
 * ============================================================================
 */

// ===================== MODULE CONFIG =====================
#define PIN_RED_LED        D6
#define PIN_GREEN_LED      D7
#define PIN_BUZZER         D0
#define BUZZER_ACTIVE_LOW  0   // 0 = Active-HIGH, 1 = Active-LOW

const unsigned long ALERT_BEEP_PERIOD_MS = 2000UL;
const unsigned long ALERT_BEEP_ON_MS     = 150UL;
const unsigned long FAULT_BLINK_MS       = 400UL;
const unsigned long CALL_BLINK_MS        = 500UL;
const unsigned long CALL_BUZZ_ONCE_MS    = 1500UL;

// ===================== MODULE TYPES & STATE =====================
enum AlertPattern : uint8_t {
  PATTERN_READY = 0,
  PATTERN_ALERT_BEEP,
  PATTERN_FAULT_BLINK,
  PATTERN_NURSE_CALL,
  PATTERN_ACK_SILENCE
};

AlertPattern currentPattern = PATTERN_READY;
unsigned long patternStartedMs = 0;

// ===================== HARDWARE HELPER =====================
inline void setBuzzer(bool on) {
#if BUZZER_ACTIVE_LOW
  digitalWrite(PIN_BUZZER, on ? LOW : HIGH);
#else
  digitalWrite(PIN_BUZZER, on ? HIGH : LOW);
#endif
}

// ===================== MODULE API =====================
void alertIoBegin() {
  // ปิดเสียง Buzzer ก่อนตั้ง pinMode เพื่อกันเสียงดังลั่นตอนบูต
  setBuzzer(false);
  pinMode(PIN_BUZZER, OUTPUT);

  digitalWrite(PIN_RED_LED, LOW);
  pinMode(PIN_RED_LED, OUTPUT);

  digitalWrite(PIN_GREEN_LED, HIGH);
  pinMode(PIN_GREEN_LED, OUTPUT);

  currentPattern = PATTERN_READY;
  patternStartedMs = millis();
}

void alertIoSetPattern(AlertPattern nextPattern, unsigned long now) {
  if (currentPattern != nextPattern) {
    currentPattern = nextPattern;
    patternStartedMs = now;
  }
}

void alertIoUpdate(unsigned long now) {
  unsigned long elapsed = now - patternStartedMs;

  switch (currentPattern) {
    case PATTERN_READY:
      digitalWrite(PIN_GREEN_LED, HIGH);
      digitalWrite(PIN_RED_LED, LOW);
      setBuzzer(false);
      break;

    case PATTERN_ALERT_BEEP: {
      digitalWrite(PIN_GREEN_LED, LOW);
      digitalWrite(PIN_RED_LED, HIGH);
      bool beep = ((elapsed % ALERT_BEEP_PERIOD_MS) < ALERT_BEEP_ON_MS);
      setBuzzer(beep);
      break;
    }

    case PATTERN_FAULT_BLINK: {
      digitalWrite(PIN_GREEN_LED, LOW);
      bool redOn = (((elapsed / FAULT_BLINK_MS) % 2UL) == 0UL);
      digitalWrite(PIN_RED_LED, redOn ? HIGH : LOW);
      setBuzzer(false);
      break;
    }

    case PATTERN_NURSE_CALL: {
      digitalWrite(PIN_GREEN_LED, LOW);
      bool redOn = (((elapsed / CALL_BLINK_MS) % 2UL) == 0UL);
      digitalWrite(PIN_RED_LED, redOn ? HIGH : LOW);
      setBuzzer(elapsed < CALL_BUZZ_ONCE_MS);
      break;
    }

    case PATTERN_ACK_SILENCE: {
      digitalWrite(PIN_GREEN_LED, LOW);
      bool redOn = (((elapsed / 1000UL) % 2UL) == 0UL);
      digitalWrite(PIN_RED_LED, redOn ? HIGH : LOW);
      setBuzzer(false);
      break;
    }
  }
}

// ===================== STANDALONE DEMO =====================
void setup() {
  Serial.begin(115200);
  delay(200);
  alertIoBegin();
  Serial.println(F("M03_LED_Buzzer_NonBlocking Ready. Send 0=READY, 1=ALERT, 2=FAULT, 3=CALL, 4=ACK"));
}

void loop() {
  unsigned long now = millis();

  while (Serial.available() > 0) {
    char c = (char)Serial.read();
    if (c == '0') { alertIoSetPattern(PATTERN_READY, now);       Serial.println(F("PATTERN -> READY")); }
    if (c == '1') { alertIoSetPattern(PATTERN_ALERT_BEEP, now);  Serial.println(F("PATTERN -> ALERT_BEEP")); }
    if (c == '2') { alertIoSetPattern(PATTERN_FAULT_BLINK, now); Serial.println(F("PATTERN -> FAULT_BLINK")); }
    if (c == '3') { alertIoSetPattern(PATTERN_NURSE_CALL, now);  Serial.println(F("PATTERN -> NURSE_CALL")); }
    if (c == '4') { alertIoSetPattern(PATTERN_ACK_SILENCE, now); Serial.println(F("PATTERN -> ACK_SILENCE")); }
  }

  alertIoUpdate(now);
}
