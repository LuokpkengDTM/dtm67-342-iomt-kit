/*
 * DTM67-342 Internet of Things for Medical Application
 * Lab 5.1: Threshold Detection via Serial (Code 1)
 *
 * การตั้งค่าใน Arduino IDE 2.x:
 *   - Board: NodeMCU 1.0 (ESP-12E Module)
 *   - Serial Monitor: 115200 baud
 *   - Library ที่ต้องติดตั้งผ่าน Library Manager:
 *       1) DHT sensor library (by Adafruit)
 *       2) Adafruit Unified Sensor (กด Install All เมื่อระบบถาม)
 *
 * วงจรที่ใช้: ผัง 3.1 (NodeMCU + DHT11 Sensor Module 3 ขา บน Breadboard)
 *   - NodeMCU 3V3 -> รางแดง L+ -> DHT11 VCC (แถว 11)
 *   - NodeMCU GND -> รางน้ำเงิน L- -> DHT11 GND (แถว 12)
 *   - NodeMCU D5  -> DHT11 DATA (แถว 10)
 *
 * หมายเหตุ: ตรวจป้ายชื่อขาบนบอร์ด DHT11 จริงทุกครั้งก่อนเสียบสาย (บางล็อตสลับตำแหน่งขา)
 */

#include <DHT.h>

#define DHT_PIN D5
#define DHT_TYPE DHT11

DHT dht(DHT_PIN, DHT_TYPE);

const float TEMP_LIMIT_C = 30.0f;
const float HUM_LIMIT_PCT = 70.0f;
const unsigned long INTERVAL_MS = 2500;
unsigned long lastSample = 0;

void setup() {
  Serial.begin(115200);
  dht.begin();
  Serial.println("Lab 5.1 | Environmental monitoring");
}

void loop() {
  unsigned long now = millis();
  if (now - lastSample < INTERVAL_MS) return;
  lastSample = now;

  float h = dht.readHumidity();
  float t = dht.readTemperature();
  if (isnan(t) || isnan(h) || h < 0 || h > 100) {
    Serial.println("SENSOR ERROR | reading invalid");
    return;
  }

  bool tempAlarm = (t >= TEMP_LIMIT_C);
  bool humAlarm = (h >= HUM_LIMIT_PCT);
  Serial.print("Time_ms = ");
  Serial.print(now);
  Serial.print(" T_C = ");
  Serial.print(t, 1);
  Serial.print(" RH_pct = ");
  Serial.print(h, 1);
  Serial.print(" Status = ");
  if (tempAlarm && humAlarm) Serial.println("BOTH_ALERT");
  else if (tempAlarm) Serial.println("TEMP_ALERT");
  else if (humAlarm) Serial.println("HUMID_ALERT");
  else Serial.println("NORMAL");
}
