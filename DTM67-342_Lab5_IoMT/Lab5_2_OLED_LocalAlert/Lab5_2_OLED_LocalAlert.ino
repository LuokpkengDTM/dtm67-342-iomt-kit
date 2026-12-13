/*
 * DTM67-342 Internet of Things for Medical Application
 * Lab 5.2: OLED and Local Alert (Code 2)
 *
 * การตั้งค่าใน Arduino IDE 2.x:
 *   - Board: NodeMCU 1.0 (ESP-12E Module)
 *   - Serial Monitor: 115200 baud
 *   - Library ที่ต้องติดตั้งผ่าน Library Manager:
 *       1) Adafruit SSD1306
 *       2) Adafruit GFX Library
 *       3) DHT sensor library (by Adafruit) + Adafruit Unified Sensor
 *
 * วงจรที่ใช้: ผัง 3.2 (NodeMCU + DHT11 + OLED I2C + LED แดง/เขียว + R 330R x2 + Active Buzzer)
 *   - DHT11:        DATA -> D5, VCC -> 3V3, GND -> GND
 *   - OLED SSD1306: VCC -> 3V3, GND -> GND, SDA -> D2, SCL -> D1
 *   - LED สีแดง:    D6 -> R1 (330 Ω) -> LED แดง (+) -> (-) -> GND
 *   - LED สีเขียว:  D7 -> R2 (330 Ω) -> LED เขียว (+) -> (-) -> GND
 *   - Active Buzzer: D0 -> Buzzer (+) -> (-) -> GND
 *
 * หมายเหตุ:
 *   - แก้ไขค่า OLED_ADDR ด้านล่างให้ตรงกับ Address ที่สแกนได้จาก Lab 4.1 (เช่น 0x3C หรือ 0x3D)
 *   - ช่วง 2.5 วินาทีแรกหลังเปิดบอร์ด จอจะแสดง DATA UNAVAILABLE / Status ERROR ชั่วคราวก่อนอ่านเซนเซอร์รอบแรก
 *   - กรณีทดสอบถอดสาย DATA ให้ถอดสาย USB ตัดไฟก่อนถอดสาย DATA แล้วจึงเสียบ USB กลับเข้าไปใหม่
 */

#include <Adafruit_SSD1306.h>
#include <Adafruit_GFX.h>
#include <Wire.h>
#include <DHT.h>

#define DHT_PIN D5
#define RED_LED D6
#define GREEN_LED D7
#define BUZZER_PIN D0
#define DHT_TYPE DHT11

const uint8_t OLED_ADDR = 0x3C;  // <-- แก้ให้ตรงกับ Address จาก Lab 4.1 (เช่น 0x3C หรือ 0x3D)
const unsigned long SAMPLE_MS = 2500;
const unsigned long SCREEN_MS = 500;

DHT dht(DHT_PIN, DHT_TYPE);
Adafruit_SSD1306 screen(128, 64, &Wire, -1);
float tC = NAN, rh = NAN;
bool valid = false, alarmOn = false;
unsigned long sampleAt = 0, screenAt = 0;

void setup() {
  pinMode(RED_LED, OUTPUT);
  pinMode(GREEN_LED, OUTPUT);
  pinMode(BUZZER_PIN, OUTPUT);
  digitalWrite(BUZZER_PIN, LOW);
  Serial.begin(115200);
  dht.begin();
  Wire.begin(D2, D1);
  Wire.setClock(100000);
  if (!screen.begin(SSD1306_SWITCHCAPVCC, OLED_ADDR)) {
    Serial.println("OLED init failed - check address");
    while (true) {
      digitalWrite(BUZZER_PIN, LOW);
      delay(500);
    }
  }
  Serial.println("Lab 5.2 | Local environment alert");
}

void loop() {
  unsigned long now = millis();
  if (now - sampleAt >= SAMPLE_MS) {
    sampleAt = now;
    rh = dht.readHumidity();
    tC = dht.readTemperature();
    valid = !isnan(tC) && !isnan(rh) && rh >= 0 && rh <= 100;
    alarmOn = valid && (tC >= 30.0f || rh >= 70.0f);
    Serial.print("T = ");
    Serial.print(tC, 1);
    Serial.print(" RH = ");
    Serial.print(rh, 1);
    Serial.print(" Status = ");
    Serial.println(!valid ? "SENSOR_ERROR" : (alarmOn ? "ALERT" : "NORMAL"));
  }

  digitalWrite(GREEN_LED, (valid && !alarmOn) ? HIGH : LOW);
  digitalWrite(RED_LED, (!valid || alarmOn) ? HIGH : LOW);
  bool beep = (valid && alarmOn && (now % 2000UL < 150UL));
  digitalWrite(BUZZER_PIN, beep ? HIGH : LOW);

  if (now - screenAt >= SCREEN_MS) {
    screenAt = now;
    screen.clearDisplay();
    screen.setTextColor(SSD1306_WHITE);
    screen.setTextSize(1);
    screen.setCursor(0, 0);
    screen.println("IoMT ENVIRONMENT");
    screen.drawLine(0, 11, 127, 11, SSD1306_WHITE);
    if (valid) {
      screen.setCursor(0, 18);
      screen.print("Temp: ");
      screen.print(tC, 1);
      screen.println(" C");
      screen.setCursor(0, 30);
      screen.print("RH: ");
      screen.print(rh, 1);
      screen.println(" %");
    } else {
      screen.setCursor(0, 18);
      screen.println("DATA UNAVAILABLE");
    }
    screen.setCursor(0, 46);
    screen.print("Status ");
    screen.println(!valid ? "ERROR" : (alarmOn ? "ALERT" : "NORMAL"));
    screen.setCursor(0, 57);
    screen.println("TRAINING / DEMO ONLY");
    screen.display();
  }
}
