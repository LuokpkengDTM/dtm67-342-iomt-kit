/*
 * DTM67-342 Internet of Things for Medical Application
 * Lab 3.3: Moving Average and Data Quality (Code 3)
 *
 * การตั้งค่าใน Arduino IDE 2.x:
 *   - Board: NodeMCU 1.0 (ESP-12E Module)
 *   - เปิด Tools -> Serial Plotter ที่ 115200 baud
 *
 * สิ่งที่ต้องปรับก่อน Upload:
 *   1. นำค่า ADC_DARK และ ADC_BRIGHT ที่วัดได้จริงจาก Lab 3.2 มาแทนค่าด้านล่าง
 *   2. ทดลองรอบที่ 1 ใช้ WINDOW = 10 จากนั้นเปลี่ยน WINDOW = 3 แล้วทดลองรอบที่ 2
 */

const uint8_t LDR_PIN = A0;
const int ADC_DARK = 100;       // <-- แทนที่ด้วยค่า Dark ADC จาก Lab 3.2
const int ADC_BRIGHT = 700;     // <-- แทนที่ด้วยค่า Bright ADC จาก Lab 3.2
const uint8_t WINDOW = 10;      // <-- รอบแรกใช้ 10, รอบสองเปลี่ยนเป็น 3
const unsigned long SAMPLE_MS = 500;

int bufferADC[WINDOW] = {0};
long sumADC = 0;
uint8_t countADC = 0;
uint8_t pos = 0;
unsigned long lastSample = 0;

float toLightPercent(float adc) {
  float pct = (adc - ADC_DARK) * 100.0f / (ADC_BRIGHT - ADC_DARK);
  return constrain(pct, 0.0f, 100.0f);
}

void setup() {
  Serial.begin(115200);
  delay(300);
  if (ADC_BRIGHT <= ADC_DARK + 20) {
    Serial.println("ERROR: Set the correct DARK/BRIGHT ADC values");
    while (true) {
      delay(1000);
    }
  }
}

void loop() {
  unsigned long now = millis();
  if (now - lastSample < SAMPLE_MS) return;
  lastSample = now;

  int rawADC = analogRead(LDR_PIN);
  if (countADC == WINDOW) {
    sumADC -= bufferADC[pos];
  } else {
    countADC++;
  }
  bufferADC[pos] = rawADC;
  sumADC += rawADC;
  pos = (pos + 1) % WINDOW;

  float averageADC = (float)sumADC / countADC;
  float rawPct = toLightPercent(rawADC);
  float smoothPct = toLightPercent(averageADC);

  Serial.print("Raw pct:");
  Serial.print(rawPct, 1);
  Serial.print("\tSmooth pct:");
  Serial.println(smoothPct, 1);
}
