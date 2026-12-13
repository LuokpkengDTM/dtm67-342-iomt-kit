/*
 * DTM67-342 Internet of Things for Medical Application
 * Lab 3.2: ADC-to-Voltage and Relative Light Index (Code 2)
 *
 * การตั้งค่าใน Arduino IDE 2.x:
 *   - Board: NodeMCU 1.0 (ESP-12E Module)
 *   - Serial Monitor: 115200 baud
 *
 * วิธีปรับเทียบ (Calibration):
 *   1. ปิดแสงที่ LDR ด้วยมือหรือถ้วยทึบ แล้วพิมพ์ D ส่งใน Serial Monitor เพื่อบันทึก Dark ADC
 *   2. เปิดรับแสงจากไฟห้องหรือโคมไฟ แล้วพิมพ์ B ส่งใน Serial Monitor เพื่อบันทึก Bright ADC
 *   3. ต้องได้ Bright ADC > Dark ADC มากกว่า 20 ระดับ และจดค่าทั้งสองไปใช้ใน Lab 3.3
 */

const uint8_t LDR_PIN = A0;
const float ADC_A0_FULL_SCALE_V = 3.20f;
int adcDark = -1;
int adcBright = 1;
unsigned long lastPrint = 0;

int readAverageADC() {
  long sum = 0;
  for (int i = 0; i < 16; i++) {
    sum += analogRead(LDR_PIN);
    delay(3);
  }
  return sum / 16;
}

void setup() {
  Serial.begin(115200);
  delay(300);
  Serial.println("Lab 3.2 | Cover LDR, send D. Illuminate, send B.");
}

void loop() {
  while (Serial.available()) {
    char cmd = Serial.read();
    if (cmd == 'D' || cmd == 'd') {
      adcDark = readAverageADC();
      Serial.print("Dark ADC = ");
      Serial.println(adcDark);
    } else if (cmd == 'B' || cmd == 'b') {
      adcBright = readAverageADC();
      Serial.print("Bright ADC = ");
      Serial.println(adcBright);
    }
  }

  if (millis() - lastPrint < 750) return;
  lastPrint = millis();

  int adc = readAverageADC();
  float voltageV = adc * ADC_A0_FULL_SCALE_V / 1023.0f;
  Serial.print("ADC=");
  Serial.print(adc);
  Serial.print(" | Voltage=");
  Serial.print(voltageV, 3);
  Serial.print(" V");

  if (adcDark >= 0 && adcBright > adcDark + 20) {
    float lightIndex = (adc - adcDark) * 100.0f / (adcBright - adcDark);
    lightIndex = constrain(lightIndex, 0.0f, 100.0f);
    Serial.print(" | LightIndex=");
    Serial.print(lightIndex, 1);
    Serial.println(" %");
  } else {
    Serial.println(" | LightIndex=not calibrated (D, then B)");
  }
}
