/*
 * DTM67-342 Internet of Things for Medical Application (IoMT)
 * Lab 6.4: Integrated Motion, Proximity and Tilt Alert Prototype
 *
 * บอร์ด: NodeMCU 1.0 (ESP-12E Module) | Serial Monitor: 115200 baud
 * การต่อสาย (อ้างอิงผัง 5.4 และ Lab6_3D_Wiring_Guide.html โหมด 5.4):
 *   - HC-SR04    : VCC -> VV (5V), GND -> GND, TRIG -> D5, ECHO -> 2.2kΩ/3.3kΩ Divider -> D6
 *   - PIR SR501  : VCC -> VV (5V), GND -> GND, OUT -> D7
 *   - Tilt SW    : ขา 1 -> D2 (INPUT_PULLUP), ขา 2 -> GND
 *   - Red LED    : D1 -> R4 (330 Ω) -> Red LED (+) -> (-) GND
 *   - Green LED  : D8 -> R3 (330 Ω) -> Green LED (+) -> (-) GND  [ดึง D8 LOW ตอนบูต ปลอดภัย]
 *   - Buzzer     : D0 -> Active Buzzer (+) -> (-) GND
 *
 * คำสั่ง Serial Monitor:
 *   - 'A' : รับทราบแจ้งเตือน (ACK) — ต้องเคลียร์เงื่อนไขต่อเนื่อง >= 1 วินาทีจึงจะ Re-arm
 *   - 'C' : บันทึกแนวอ้างอิงของ Tilt Switch ใหม่ (TILT_REFERENCE_CAPTURED)
 *
 * ขอบเขต: ใช้เพื่อการศึกษาบนโต๊ะทดลองเท่านั้น ไม่ใช่อุปกรณ์ตรวจจับการหกล้มทางคลินิก
 */

const uint8_t TRIG_PIN = D5, ECHO_PIN = D6, PIR_PIN = D7;
const uint8_t TILT_PIN = D2, RED_LED = D1, GREEN_LED = D8, BUZZER = D0;

const unsigned long WARMUP_MS = 60000UL;       // รอ PIR ปรับสภาพ 60 วินาที
const unsigned long SAMPLE_MS = 250UL;         // รอบอ่านเซนเซอร์ทุก 250 ms
const unsigned long TILT_DEBOUNCE_MS = 80UL;   // Debounce Tilt Switch 80 ms
const unsigned long CONFIRM_MS = 750UL;        // ยืนยันเงื่อนไขต่อเนื่อง >= 750 ms ก่อน ALERT
const unsigned long REARM_MS = 1000UL;         // ยกเลิกเงื่อนไขต่อเนื่อง >= 1000 ms ก่อน Re-arm
const unsigned long ECHO_TIMEOUT_US = 26000UL; // Timeout Ultrasonic Echo
const float NEAR_LIMIT_CM = 60.0f;             // เกณฑ์ระยะใกล้ < 60 cm

int tiltRaw = HIGH, tiltStable = HIGH, tiltReference = HIGH;
unsigned long tiltChangedAt = 0;
bool tiltChanged = false;
bool pirHigh = false, distanceValid = false;
float distanceCm = 0.0f;
bool alarmLatched = false, armed = true, candidate = false;
unsigned long lastSampleMs = 0, candidateSince = 0, clearSince = 0;
unsigned long alarmSince = 0;

bool readDistance(float &cm) {
  digitalWrite(TRIG_PIN, LOW);
  delayMicroseconds(3);
  digitalWrite(TRIG_PIN, HIGH);
  delayMicroseconds(10);
  digitalWrite(TRIG_PIN, LOW);
  unsigned long duration = pulseIn(ECHO_PIN, HIGH, ECHO_TIMEOUT_US);
  if (duration == 0) return false;
  cm = duration * 0.0343f / 2.0f;
  return (cm >= 2.0f && cm <= 400.0f);
}

void serviceTilt(unsigned long now) {
  int current = digitalRead(TILT_PIN);
  if (current != tiltRaw) {
    tiltRaw = current;
    tiltChangedAt = now;
  }
  if (tiltStable != tiltRaw && now - tiltChangedAt >= TILT_DEBOUNCE_MS) {
    tiltStable = tiltRaw;
  }
  tiltChanged = (tiltStable != tiltReference);
}

void updateOutputs(unsigned long now) {
  bool fault = (now >= WARMUP_MS && !distanceValid);
  digitalWrite(GREEN_LED, (!alarmLatched && !fault) ? HIGH : LOW);
  digitalWrite(RED_LED, alarmLatched ? ((now / 250UL) % 2UL) : fault);
  digitalWrite(BUZZER, (alarmLatched && (now - alarmSince < 800UL)) ? HIGH : LOW);
}

void setup() {
  Serial.begin(115200);
  pinMode(TRIG_PIN, OUTPUT);
  pinMode(ECHO_PIN, INPUT);
  pinMode(PIR_PIN, INPUT);
  pinMode(TILT_PIN, INPUT_PULLUP);
  pinMode(RED_LED, OUTPUT);
  pinMode(GREEN_LED, OUTPUT);
  pinMode(BUZZER, OUTPUT);
  digitalWrite(TRIG_PIN, LOW);
  digitalWrite(RED_LED, LOW);
  digitalWrite(GREEN_LED, LOW);
  digitalWrite(BUZZER, LOW);
  delay(100);
  tiltRaw = tiltStable = tiltReference = digitalRead(TILT_PIN);
  tiltChangedAt = millis();
  Serial.println("Lab 6.4 | Warm-up PIR for 60 s");
  Serial.println("A = acknowledge, C = capture tilt reference");
}

void loop() {
  unsigned long now = millis();
  serviceTilt(now);

  // ประมวลผลคำสั่งจาก Serial Monitor ('A' = ACK, 'C' = Capture Tilt Reference)
  while (Serial.available()) {
    char c = Serial.read();
    if ((c == 'A' || c == 'a') && alarmLatched) {
      alarmLatched = false;
      Serial.println("ACK: condition must clear before re-alarm");
    } else if (c == 'C' || c == 'c') {
      tiltReference = tiltStable;
      tiltChanged = false;
      candidate = false;
      Serial.println("TILT_REFERENCE_CAPTURED");
    }
  }

  if (now - lastSampleMs >= SAMPLE_MS) {
    lastSampleMs = now;
    distanceValid = readDistance(distanceCm);
    pirHigh = (digitalRead(PIR_PIN) == HIGH);
    bool warmed = (now >= WARMUP_MS);
    bool near = (distanceValid && distanceCm < NEAR_LIMIT_CM);
    bool condition = warmed && near && (pirHigh || tiltChanged);

    if (condition) {
      clearSince = 0;
      if (!candidate) { candidate = true; candidateSince = now; }
      if (armed && !alarmLatched && now - candidateSince >= CONFIRM_MS) {
        alarmLatched = true;
        alarmSince = now;
        armed = false;
        Serial.println("ALERT : near AND (PIR or tilt changed)");
      }
    } else {
      candidate = false;
      if (clearSince == 0) clearSince = now;
      if (!alarmLatched && (now - clearSince >= REARM_MS)) armed = true;
    }

    Serial.print("PIR = "); Serial.print(pirHigh ? "1" : "0");
    Serial.print(" TILT_CHANGE = "); Serial.print(tiltChanged ? "1" : "0");
    Serial.print(" DIST_CM = ");
    if (distanceValid) Serial.print(distanceCm, 1);
    else Serial.print("INVALID");
    Serial.print(" STATE = ");
    if (!warmed) Serial.println("WARMUP");
    else if (alarmLatched) Serial.println("ALERT");
    else if (!distanceValid) Serial.println("SENSOR_FAULT");
    else Serial.println("READY");
  }

  updateOutputs(millis());
  yield();
}
