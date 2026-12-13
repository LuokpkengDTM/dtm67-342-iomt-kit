/*
 * DTM67-342 Internet of Things for Medical Application
 * Lab 1.3: DHT11 Data for Serial Plotter (Code 3)
 *
 * การตั้งค่าใน Arduino IDE 2.x:
 *   - Board: NodeMCU 1.0 (ESP-12E Module)
 *   - ปิด Serial Monitor ก่อน แล้วเปิด Tools > Serial Plotter ที่ 115200 baud
 *   - Library ที่ต้องติดตั้งผ่าน Library Manager:
 *       1) DHT sensor library (by Adafruit)
 *       2) Adafruit Unified Sensor
 *
 * วงจรที่ใช้: โหมด 1.2 / 1.3 (วงจรเดิมจาก Lab 1.2 ไม่ต้องแก้สาย)
 *   - NodeMCU 3V3 -> รางแดง L+ -> DHT11 VCC (แถว 11)
 *   - NodeMCU GND -> รางน้ำเงิน L- -> DHT11 GND (แถว 12)
 *   - NodeMCU D5 (GPIO14) -> DHT11 DATA (แถว 10)
 *
 * รูปแบบเอาต์พุตสำหรับ Serial Plotter:
 *   Temp_C:<อุณหภูมิ>\tHumidity_pct:<ความชื้นสัมพัทธ์>
 */

#include <DHT.h>

#define DHT_PIN D5
#define DHT_TYPE DHT11

DHT dht(DHT_PIN, DHT_TYPE);

void setup() {
  Serial.begin(115200);
  dht.begin();
}

void loop() {
  delay(2000);

  float temperature = dht.readTemperature();
  float humidity = dht.readHumidity();

  if (isnan(temperature) || isnan(humidity)) {
    return;
  }

  Serial.print("Temp_C:");
  Serial.print(temperature, 1);
  Serial.print("\tHumidity_pct:");
  Serial.println(humidity, 1);
}
