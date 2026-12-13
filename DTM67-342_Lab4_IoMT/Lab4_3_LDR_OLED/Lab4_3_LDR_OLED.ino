/*
 * DTM67-342 Internet of Things for Medical Application
 * Lab 4.3: LDR Sensor Monitoring on OLED (Code 3)
 *
 * การตั้งค่าใน Arduino IDE 2.x:
 *   - Board: NodeMCU 1.0 (ESP-12E Module)
 *   - Serial Monitor: 115200 baud
 *   - คำสั่งปรับเทียบผ่าน Serial Monitor:
 *       พิมพ์ D แล้วกด Enter -> บันทึกค่ามืด (DARK_ADC)
 *       พิมพ์ B แล้วกด Enter -> บันทึกค่าสว่าง (BRIGHT_ADC)
 *       พิมพ์ R แล้วกด Enter -> รีเซ็ตการปรับเทียบ
 *
 * วงจรที่ใช้: ผัง 5.2 (NodeMCU + OLED I2C + LDR Module 4 ขา + R1 1k + R2 10k)
 *   - LDR Module: VCC -> 3V3, GND -> GND, AO -> R1 (1k) -> จุดร่วม (A0 & R2 10k) -> GND
 *   - OLED I2C:   VCC -> 3V3, GND -> GND, SDA -> D2, SCL -> D1
 *
 * หมายเหตุ:
 *   - แก้ไขค่า OLED_ADDR ให้ตรงกับค่าที่สแกนได้จาก Lab 4.1 (เช่น 0x3C หรือ 0x3D)
 *   - เพิ่มบรรทัดแสดง "Status: CALIBRATE/DIM/NORMAL" บนจอ OLED เพื่อให้ตรงกับตารางผลการทดลองหน้า 9
 *   - เกณฑ์ DIM_THRESHOLD_PCT = 30% มีไว้เพื่อการเรียนรู้เท่านั้น ไม่ใช่เกณฑ์ทางคลินิก
 */

#include <Adafruit_GFX.h>
#include <Adafruit_SSD1306.h>
#include <Wire.h>

const uint8_t OLED_ADDR = 0x3C;  // <-- แก้ให้ตรงกับ Address จาก Lab 4.1 (เช่น 0x3C หรือ 0x3D)
const uint8_t LDR_PIN = A0;
const unsigned long SAMPLE_INTERVAL_MS = 400;
const int MIN_CAL_SPAN = 20;
const float DIM_THRESHOLD_PCT = 30.0f;

Adafruit_SSD1306 display(128, 64, &Wire, -1);

int darkADC = -1;
int brightADC = -1;
unsigned long lastSample = 0;

int readADC() {
  long sum = 0;
  for (int i = 0; i < 8; i++) {
    sum += analogRead(LDR_PIN);
    delay(2);
  }
  return (int)(sum / 8);
}

bool calibrated() {
  return darkADC >= 0 && brightADC >= 0 &&
         abs(brightADC - darkADC) >= MIN_CAL_SPAN;
}

float relativeLightPct(int adc) {
  float pct = 100.0f * (adc - darkADC) / (brightADC - darkADC);
  return constrain(pct, 0.0f, 100.0f);
}

void readCommands() {
  while (Serial.available()) {
    char cmd = Serial.read();
    if (cmd == 'D' || cmd == 'd') {
      darkADC = readADC();
      Serial.print("DARK ADC = ");
      Serial.println(darkADC);
    } else if (cmd == 'B' || cmd == 'b') {
      brightADC = readADC();
      Serial.print("BRIGHT ADC = ");
      Serial.println(brightADC);
    } else if (cmd == 'R' || cmd == 'r') {
      darkADC = -1;
      brightADC = -1;
      Serial.println("Calibration reset");
    }
  }
}

void setup() {
  Serial.begin(115200);
  Wire.begin(D2, D1);
  Wire.setClock(100000);

  if (!display.begin(SSD1306_SWITCHCAPVCC, OLED_ADDR)) {
    Serial.println("OLED initialization failed");
    while (true) delay(1000);
  }

  Serial.println("Send D in the dark; send B in bright light; R resets");
}

void loop() {
  readCommands();
  if (millis() - lastSample < SAMPLE_INTERVAL_MS) return;
  lastSample = millis();

  int adc = readADC();
  bool valid = calibrated();
  float lightPct = valid ? relativeLightPct(adc) : 0.0f;
  const char* status = !valid ? "CALIBRATE" :
                       (lightPct < DIM_THRESHOLD_PCT ? "DIM" : "NORMAL");

  display.clearDisplay();
  display.setTextColor(SSD1306_WHITE);
  display.setTextSize(1);

  display.setCursor(0, 0);
  display.println("PATIENT ROOM (DEMO)");
  display.drawLine(0, 10, 127, 10, SSD1306_WHITE);

  display.setCursor(0, 14);
  display.print("ADC: ");
  display.println(adc);

  display.setCursor(0, 25);
  display.print("Light: ");
  if (valid) {
    display.print(lightPct, 1);
    display.println("%");
  } else {
    display.println("-- (D / B)");
  }

  // แสดงสถานะบนหน้าจอ OLED (CALIBRATE / DIM / NORMAL) ให้ครบตามตารางผลแลป 4.3
  display.setCursor(0, 38);
  display.print("Status: ");
  display.println(status);

  display.setCursor(0, 56);
  display.println("DEMO / NOT LUX");
  display.display();

  Serial.print("ADC = ");
  Serial.print(adc);
  if (valid) {
    Serial.print(" Light_pct = ");
    Serial.print(lightPct, 1);
  } else {
    Serial.print(" Light_pct = not_calibrated");
  }
  Serial.print(" Status = ");
  Serial.println(status);
}
