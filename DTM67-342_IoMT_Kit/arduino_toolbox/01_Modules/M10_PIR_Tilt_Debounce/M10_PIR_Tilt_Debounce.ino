/*
 * DTM67-342 IoMT Toolbox — M10: PIR HC-SR501 (Warm-up) + Tilt SW-520D (80ms Debounce)
 * บอร์ด: NodeMCU 1.0 (ESP-12E Module) | Baud: 115200
 * การต่อสายมาตรฐาน Lab 6:
 *   - PIR HC-SR501 : VCC -> VV (5V), GND -> GND, OUT -> D7 (GPIO13, ลอจิก 3.3V โดยตรง)
 *   - Tilt SW-520D : ขา 1 -> D2 (GPIO4, INPUT_PULLUP), ขา 2 -> GND
 * คำสั่ง Serial: พิมพ์ 'C' เพื่อบันทึกแนวอ้างอิง Tilt ใหม่
 */

const uint8_t PIN_PIR = D7;
const uint8_t PIN_TILT = D2;
const unsigned long WARMUP_MS = 60000UL;
const unsigned long TILT_DEBOUNCE_MS = 80UL;
const unsigned long REPORT_MS = 500UL;

int tiltRaw = HIGH;
int tiltStable = HIGH;
int tiltRef = HIGH;
unsigned long tiltChangedAt = 0;
unsigned long lastReportMs = 0;

void serviceTilt(unsigned long now) {
  int cur = digitalRead(PIN_TILT);
  if (cur != tiltRaw) {
    tiltRaw = cur;
    tiltChangedAt = now;
  }
  if (tiltStable != tiltRaw && (now - tiltChangedAt >= TILT_DEBOUNCE_MS)) {
    tiltStable = tiltRaw;
  }
}

void setup() {
  Serial.begin(115200);
  pinMode(PIN_PIR, INPUT);
  pinMode(PIN_TILT, INPUT_PULLUP);
  delay(100);
  tiltRaw = tiltStable = tiltRef = digitalRead(PIN_TILT);
  tiltChangedAt = millis();
  Serial.println("M10 | PIR (D7, 60s Warm-up) + Tilt (D2, 80ms Debounce)");
  Serial.println("Send C to capture new tilt reference");
}

void loop() {
  unsigned long now = millis();
  serviceTilt(now);

  while (Serial.available()) {
    char c = Serial.read();
    if (c == 'C' || c == 'c') {
      tiltRef = tiltStable;
      Serial.println("TILT_REFERENCE_CAPTURED");
    }
  }

  if (now - lastReportMs >= REPORT_MS) {
    lastReportMs = now;
    bool warmed = (now >= WARMUP_MS);
    bool pirMotion = warmed && (digitalRead(PIN_PIR) == HIGH);
    bool tiltChanged = (tiltStable != tiltRef);
    Serial.print("WARMED="); Serial.print(warmed ? "1" : "0");
    Serial.print(" | PIR="); Serial.print(pirMotion ? "1" : "0");
    Serial.print(" | TILT_STATE="); Serial.print(tiltStable == LOW ? "CLOSED" : "OPEN");
    Serial.print(" | TILT_CHANGED="); Serial.println(tiltChanged ? "1" : "0");
  }
  yield();
}
