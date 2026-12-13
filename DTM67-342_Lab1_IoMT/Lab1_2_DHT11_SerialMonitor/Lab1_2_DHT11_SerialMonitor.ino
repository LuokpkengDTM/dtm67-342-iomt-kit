/*
 * DTM67-342 Internet of Things for Medical Application
 * Lab 1.2: DHT11 Data Acquisition with Error Checking (Code 2)
 *
 * การตั้งค่าใน Arduino IDE 2.x:
 *   - Board: NodeMCU 1.0 (ESP-12E Module)
 *   - Serial Monitor: 115200 baud
 *   - Library ที่ต้องติดตั้งผ่าน Library Manager:
 *       1) DHT sensor library (by Adafruit)
 *       2) Adafruit Unified Sensor (กด Install All เมื่อระบบถาม)
 *
 * วงจรที่ใช้: โหมด 1.2 / 1.3 (NodeMCU + DHT11 Sensor Module 3 ขา บน Breadboard)
 *   - NodeMCU 3V3 -> รางแดง L+ -> DHT11 VCC (แถว 11)
 *   - NodeMCU GND -> รางน้ำเงิน L- -> DHT11 GND (แถว 12)
 *   - NodeMCU D5 (GPIO14) -> DHT11 DATA (แถว 10)
 *
 * หมายเหตุ: ตรวจป้ายชื่อขาบนบอร์ด DHT11 จริงทุกครั้งก่อนเสียบสาย (บางล็อตเรียงขาต่างกัน)
 *          DHT11 ไม่ใช่เซนเซอร์วัดอุณหภูมิร่างกายและไม่สามารถใช้ตัดสินใจทางคลินิกได้
 */

#include <DHT.h>

#define DHT_PIN D5
#define DHT_TYPE DHT11

DHT dht(DHT_PIN, DHT_TYPE);

void setup() {
  Serial.begin(115200);
  dht.begin();
  Serial.println("DTM67-342 | Lab 1.2 | DHT11 Monitor");
}

void loop() {
  delay(2000);

  float humidity = dht.readHumidity();
  float temperature = dht.readTemperature();

  if (isnan(humidity) || isnan(temperature)) {
    Serial.println("ERROR: DHT11 read failed; check wiring.");
    return;
  }

  Serial.print("Time_ms=");
  Serial.print(millis());
  Serial.print(" Temp C=");
  Serial.print(temperature, 1);
  Serial.print(" RH_pct=");
  Serial.println(humidity, 1);
}
