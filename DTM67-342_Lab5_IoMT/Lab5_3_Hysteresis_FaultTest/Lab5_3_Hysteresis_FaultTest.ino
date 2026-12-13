/*
 * DTM67-342 Internet of Things for Medical Application
 * Lab 5.3: Hysteresis, Fault Handling and Test Cases (Code 3)
 *
 * การตั้งค่าใน Arduino IDE 2.x:
 *   - Board: NodeMCU 1.0 (ESP-12E Module)
 *   - Serial Monitor: 115200 baud
 *   - คำสั่งทดสอบผ่าน Serial Monitor (พิมพ์ตัวอักษรแล้วกด Enter):
 *       S -> กลับไปอ่านค่าจากเซนเซอร์ DHT11 จริง
 *       N -> ปกติ: 25.0°C, 55.0%RH
 *       T -> ร้อนเกินเกณฑ์: 32.0°C, 55.0%RH
 *       H -> ชื้นสูงเกินเกณฑ์: 26.0°C, 75.0%RH
 *       E -> ใกล้เกณฑ์ (ทดสอบ Hysteresis): 29.5°C, 68.0%RH
 *       C -> กลับสู่ช่วงปลอดการแจ้งเตือน: 28.0°C, 60.0%RH
 *       F -> จำลองการอ่านเซนเซอร์ล้มเหลว (SENSOR_ERROR, LED แดงกะพริบ, Buzzer ปิด)
 *
 * วงจรที่ใช้: ผัง 3.2 (วงจรเดียวกับ Lab 5.2 ไม่ต้องแก้สาย)
 *   - เกณฑ์ Hysteresis:
 *       อุณหภูมิ: เริ่มแจ้งเตือน >= 30.0°C (T_ON), หยุดแจ้งเตือน <= 29.0°C (T_OFF)
 *       ความชื้น: เริ่มแจ้งเตือน >= 70.0%RH (H_ON), หยุดแจ้งเตือน <= 65.0%RH (H_OFF)
 *
 * หมายเหตุ: แก้ไขค่า OLED_ADDR ด้านล่างให้ตรงกับ Address ที่สแกนได้จาก Lab 4.1 (เช่น 0x3C หรือ 0x3D)
 */

#include <Adafruit_SSD1306.h>
#include <Adafruit_GFX.h>
#include <Wire.h>
#include <DHT.h>
#include <string.h>

#define DHT_PIN D5
#define RED_LED D6
#define GREEN_LED D7
#define BUZZER_PIN D0
#define DHT_TYPE DHT11

const uint8_t OLED_ADDR = 0x3C;  // <-- แก้ให้ตรงกับ Address จาก Lab 4.1 (เช่น 0x3C หรือ 0x3D)
const float T_ON = 30.0f, T_OFF = 29.0f;
const float H_ON = 70.0f, H_OFF = 65.0f;
const unsigned long SAMPLE_MS = 2500, OLED_MS = 500;
DHT dht(DHT_PIN, DHT_TYPE);
Adafruit_SSD1306 oled(128, 64, &Wire, -1);
char mode = 'S';
float t = NAN, h = NAN;
bool valid = false, tempAlarm = false, humAlarm = false;
unsigned long lastRead = 0, lastOled = 0;
char lastState[20] = "BOOT";

const char* state() {
  if (!valid) return "SENSOR_ERROR";
  if (tempAlarm && humAlarm) return "BOTH_ALERT";
  if (tempAlarm) return "TEMP_ALERT";
  if (humAlarm) return "HUMID_ALERT";
  return "NORMAL";
}

void commandInput() {
  while (Serial.available()) {
    char c = toupper(Serial.read());
    if (c == 'S' || c == 'N' || c == 'T' || c == 'H' ||
        c == 'E' || c == 'C' || c == 'F') {
      mode = c;
      lastRead = millis() - SAMPLE_MS;
      Serial.print("MODE -> "); Serial.println(mode);
    }
  }
}

void sampleData() {
  if (mode == 'S') {
    h = dht.readHumidity();
    t = dht.readTemperature();
    valid = !isnan(t) && !isnan(h) && h >= 0 && h <= 100;
  } else {
    valid = mode != 'F';
    if (mode == 'N') { t = 25.0f; h = 55.0f; }
    if (mode == 'T') { t = 32.0f; h = 55.0f; }
    if (mode == 'H') { t = 26.0f; h = 75.0f; }
    if (mode == 'E') { t = 29.5f; h = 68.0f; }
    if (mode == 'C') { t = 28.0f; h = 60.0f; }
    if (mode == 'F') { t = NAN;   h = NAN;   }
  }
  if (valid) {
    if (!tempAlarm && t >= T_ON) tempAlarm = true;
    else if (tempAlarm && t <= T_OFF) tempAlarm = false;
    if (!humAlarm && h >= H_ON) humAlarm = true;
    else if (humAlarm && h <= H_OFF) humAlarm = false;
  }
  const char* s = state();
  if (strcmp(lastState, s) != 0) {
    Serial.print("EVENT at "); Serial.print(millis());
    Serial.print(" ms: "); Serial.print(lastState);
    Serial.print(" -> "); Serial.println(s);
    strncpy(lastState, s, sizeof(lastState) - 1);
    lastState[sizeof(lastState) - 1] = '\0';
  }
  Serial.print("mode = "); Serial.print(mode);
  Serial.print(" temp_C = "); Serial.print(t, 1);
  Serial.print(" rh_pct = "); Serial.print(h, 1);
  Serial.print(" state = "); Serial.println(s);
}

void outputControl(unsigned long now) {
  bool alert = valid && (tempAlarm || humAlarm);
  digitalWrite(GREEN_LED, valid && !alert ? HIGH : LOW);
  digitalWrite(RED_LED, !valid ? ((now / 400UL) % 2) : (alert ? HIGH : LOW));

  bool buzz = alert && (now % 2000UL < 150UL);
  digitalWrite(BUZZER_PIN, buzz ? HIGH : LOW);
}

void drawScreen() {
  oled.clearDisplay();
  oled.setTextColor(SSD1306_WHITE);
  oled.setTextSize(1);
  oled.setCursor(0, 0); oled.println("IoMT MONITOR DEMO");
  oled.drawLine(0, 11, 127, 11, SSD1306_WHITE);
  oled.setCursor(0, 17);
  if (valid) {
    oled.print("T: "); oled.print(t, 1); oled.println(" C");
    oled.setCursor(0, 29);
    oled.print("RH: "); oled.print(h, 1); oled.println(" %");
  } else oled.println("DATA UNAVAILABLE");
  oled.setCursor(0, 43); oled.print(state());
  oled.setCursor(0, 56); oled.print("Mode: "); oled.print(mode);
  oled.display();
}

void setup() {
  pinMode(RED_LED, OUTPUT);
  pinMode(GREEN_LED, OUTPUT);
  pinMode(BUZZER_PIN, OUTPUT);
  digitalWrite(BUZZER_PIN, LOW);
  Serial.begin(115200);
  dht.begin();
  Wire.begin(D2, D1);
  Wire.setClock(100000);
  if (!oled.begin(SSD1306_SWITCHCAPVCC, OLED_ADDR)) {
    Serial.println("OLED error: check I2C address");
    while (true) { digitalWrite(BUZZER_PIN, LOW); delay(500); }
  }
  Serial.println("Send S, N, T, H, E, C, F on Serial Monitor");
}

void loop() {
  unsigned long now = millis();
  commandInput();
  if (now - lastRead >= SAMPLE_MS) {
    lastRead = now;
    sampleData();
  }
  outputControl(now);
  if (now - lastOled >= OLED_MS) {
    lastOled = now;
    drawScreen();
  }
}
