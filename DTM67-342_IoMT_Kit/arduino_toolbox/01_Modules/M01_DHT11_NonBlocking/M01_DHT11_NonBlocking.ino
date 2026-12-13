/*
 * ============================================================================
 * DTM67-342 IoMT Toolbox — Layer B (Module M01)
 * M01_DHT11_NonBlocking.ino : อ่านค่า DHT11 แบบ Non-Blocking พร้อมตรวจ Error
 * ============================================================================
 * Target Board : NodeMCU 1.0 (ESP-12E Module) | Serial: 115200 baud
 * Libraries    : 1) DHT sensor library (by Adafruit)
 *                2) Adafruit Unified Sensor
 *
 * Pinout (Unified DTM67-342):
 *   - DHT11 VCC  -> 3V3
 *   - DHT11 GND  -> GND
 *   - DHT11 DATA -> D5 (GPIO14)
 *
 * ข้อควรระวังหน้าห้องสอบ:
 *   1) DHT11 อ่านถี่เกิน 2 วินาทีไม่ได้ -> ใช้ช่วงเวลาอ่าน >= 2500 ms เสมอ
 *   2) ขา D5 ชนกับปุ่มกด ISR ใน Lab 2 -> ถ้ารวม 2 โมดูล ให้ย้ายปุ่มไป D6/D7 หรือ D3
 *   3) ห้ามถอด/เสียบสาย DATA ขณะเสียบ USB อยู่ (ควรถอดสาย USB ก่อน)
 *   4) DHT11 เป็นเซนเซอร์สิ่งแวดล้อมเพื่อการเรียน ไม่ใช่อุปกรณ์วัดไข้ทางคลินิก
 * ============================================================================
 */

#include <DHT.h>

// ===================== MODULE CONFIG =====================
#define PIN_DHT         D5
#define DHT_TYPE        DHT11
const unsigned long DHT_SAMPLE_MS = 2500UL;

// ===================== MODULE STATE =====================
DHT dht(PIN_DHT, DHT_TYPE);

struct DhtReading {
  float tempC;
  float humidity;
  bool valid;
  unsigned long failCount;
  unsigned long lastSampleMs;
};

DhtReading dhtState = { NAN, NAN, false, 0UL, 0UL };

// ===================== MODULE API =====================
void dhtModuleBegin() {
  dht.begin();
  // ตั้งเวลาเริ่มต้นให้พร้อมอ่านทันทีในรอบแรกหรือหลังอุ่นเครื่อง 2.5 วินาที
  dhtState.lastSampleMs = millis();
}

// คืนค่า true เมื่อครบรอบอ่านค่าใหม่ (ใช้ใน loop โดยไม่บล็อกงานอื่น)
bool dhtModuleUpdate(unsigned long now) {
  if (now - dhtState.lastSampleMs < DHT_SAMPLE_MS) {
    return false;
  }
  dhtState.lastSampleMs = now;

  float h = dht.readHumidity();
  float t = dht.readTemperature();

  bool ok = !isnan(t) && !isnan(h) &&
            (h >= 0.0f && h <= 100.0f) &&
            (t >= -20.0f && t <= 80.0f);

  if (ok) {
    dhtState.tempC = t;
    dhtState.humidity = h;
    dhtState.valid = true;
  } else {
    dhtState.tempC = NAN;
    dhtState.humidity = NAN;
    dhtState.valid = false;
    dhtState.failCount++;
  }
  return true;
}

// ===================== STANDALONE DEMO =====================
void setup() {
  Serial.begin(115200);
  delay(200);
  dhtModuleBegin();
  Serial.println(F("M01_DHT11_NonBlocking Ready (interval=2500ms, pin=D5)"));
}

void loop() {
  unsigned long now = millis();

  if (dhtModuleUpdate(now)) {
    if (dhtState.valid) {
      Serial.print(F("Time_ms="));
      Serial.print(now);
      Serial.print(F(" Temp_C="));
      Serial.print(dhtState.tempC, 1);
      Serial.print(F(" RH_pct="));
      Serial.println(dhtState.humidity, 1);
    } else {
      Serial.print(F("ERROR: DHT11 read failed (fail_count="));
      Serial.print(dhtState.failCount);
      Serial.println(F(") — check wiring on D5"));
    }
  }
}
