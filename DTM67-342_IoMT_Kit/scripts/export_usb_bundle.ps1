<#
.SYNOPSIS
  DTM67-342 IoMT Offline Exam Kit — Clean Exam-Day USB Exporter (PowerShell 5.1 UTF-8 Safe)

.DESCRIPTION
  1. Runs scripts/sync_kit.ps1 to refresh all bundles, audits, and manifest.
  2. Cleanly copies DTM67-342_IoMT_Kit (excluding _backups), all sibling DTM67-342_Lab*_IoMT folders,
     and required IoMT Arduino libraries (excluding unrelated MPU6050/BMI160) to Destination.
  3. Generates READ_FIRST_EXAM_DAY.txt at the root of the USB bundle with setup instructions
     and any missing library warnings.
#>
[CmdletBinding()]
param(
  [string]$Destination = ''
)

$ErrorActionPreference = 'Stop'

$Utf8NoBom = New-Object System.Text.UTF8Encoding($false)
function Write-Utf8Text([string]$Path, [string]$Content) {
  $dir = Split-Path -Parent $Path
  if ($dir -and -not (Test-Path $dir)) {
    New-Item -ItemType Directory -Path $dir -Force | Out-Null
  }
  [System.IO.File]::WriteAllText($Path, $Content, $Utf8NoBom)
}

$KitRoot       = Split-Path -Parent $PSScriptRoot
$WorkspaceRoot = Split-Path -Parent $KitRoot
if ([string]::IsNullOrWhiteSpace($Destination)) {
  $Destination = Join-Path $WorkspaceRoot '_EXPORT_EXAM_USB\DTM67-342_IoMT_ExamBundle'
}
$LibrariesRoot = Join-Path $WorkspaceRoot 'libraries'
$SyncScript    = Join-Path $PSScriptRoot 'sync_kit.ps1'

Write-Host "=== DTM67-342 IoMT Exam USB Bundle Exporter ===" -ForegroundColor Cyan

# 1. Run sync_kit.ps1 first
Write-Host "[1/4] Running sync_kit.ps1..." -ForegroundColor Cyan
& $SyncScript

# 2. Prepare clean destination
Write-Host ("[2/4] Preparing destination: {0}" -f $Destination) -ForegroundColor Cyan
if (Test-Path $Destination) {
  Remove-Item -Path $Destination -Recurse -Force
}
New-Item -ItemType Directory -Path $Destination -Force | Out-Null

# 3. Copy DTM67-342_IoMT_Kit (excluding _backups) + all DTM67-342_Lab*_IoMT folders
Write-Host "[3/4] Copying Kit & Lab folders..." -ForegroundColor Cyan

function Copy-FolderFiltered([string]$Source, [string]$Target, [string[]]$ExcludeDirNames = @()) {
  New-Item -ItemType Directory -Path $Target -Force | Out-Null
  Get-ChildItem -Path $Source -Force | ForEach-Object {
    if ($_.PSIsContainer) {
      if ($ExcludeDirNames -contains $_.Name) { return }
      Copy-FolderFiltered -Source $_.FullName -Target (Join-Path $Target $_.Name) -ExcludeDirNames $ExcludeDirNames
    } else {
      if ($_.Name.StartsWith('~$')) { return }
      Copy-Item -Path $_.FullName -Destination (Join-Path $Target $_.Name) -Force
    }
  }
}

$destKit = Join-Path $Destination 'DTM67-342_IoMT_Kit'
Copy-FolderFiltered -Source $KitRoot -Target $destKit -ExcludeDirNames @('_backups', 'node_modules', '.git')
Write-Host "  [OK] Copied DTM67-342_IoMT_Kit (excluded _backups)" -ForegroundColor Green

$copiedLabs = New-Object System.Collections.ArrayList
Get-ChildItem -Path $WorkspaceRoot -Directory | Where-Object { $_.Name -match '^DTM67-342_Lab\d+_IoMT$' } | Sort-Object Name | ForEach-Object {
  $destLab = Join-Path $Destination $_.Name
  Copy-FolderFiltered -Source $_.FullName -Target $destLab
  [void]$copiedLabs.Add($_.Name)
  Write-Host ("  [OK] Copied {0}" -f $_.Name) -ForegroundColor Green
}

# Copy ONLY required IoMT libraries (exclude unrelated MPU6050 / BMI160 libraries)
$destLibs = Join-Path $Destination 'libraries'
New-Item -ItemType Directory -Path $destLibs -Force | Out-Null

$excludeLibPatterns = @('*MPU6050*', '*BMI160*')
$copiedLibs = New-Object System.Collections.ArrayList

if (Test-Path $LibrariesRoot) {
  Get-ChildItem -Path $LibrariesRoot -Directory | Sort-Object Name | ForEach-Object {
    $dirName = $_.Name
    $isExcluded = $false
    foreach ($pat in $excludeLibPatterns) {
      if ($dirName -like $pat) { $isExcluded = $true; break }
    }
    if ($isExcluded) {
      Write-Host ("  [SKIP] Excluded unrelated library: {0}" -f $dirName) -ForegroundColor DarkGray
      return
    }
    Copy-FolderFiltered -Source $_.FullName -Target (Join-Path $destLibs $dirName)
    [void]$copiedLibs.Add($dirName)
    Write-Host ("  [OK] Copied library: {0}" -f $dirName) -ForegroundColor Green
  }
}

# Check missing libraries dynamically by checking standard required headers in $destLibs
$requiredCheck = @(
  @{ Header = 'DHT.h';               Name = 'DHT sensor library (by Adafruit)';                              Labs = 'Lab 1, Lab 5' },
  @{ Header = 'Adafruit_Sensor.h';   Name = 'Adafruit Unified Sensor (by Adafruit)';                         Labs = 'Lab 1, Lab 5' },
  @{ Header = 'Adafruit_SSD1306.h';  Name = 'Adafruit SSD1306 (by Adafruit)';                                Labs = 'Lab 4, Lab 5' },
  @{ Header = 'Adafruit_GFX.h';      Name = 'Adafruit GFX Library (by Adafruit)';                            Labs = 'Lab 4, Lab 5' },
  @{ Header = 'LiquidCrystal_I2C.h'; Name = 'LiquidCrystal_I2C (by Martin Kubovcik / Frank de Brabander)';   Labs = 'Lab 4.4' }
)

$missingWarnings = New-Object System.Collections.ArrayList
foreach ($req in $requiredCheck) {
  $hit = Get-ChildItem -Path $destLibs -Filter $req.Header -Recurse -File -ErrorAction SilentlyContinue | Select-Object -First 1
  if (-not $hit) {
    [void]$missingWarnings.Add(("  [!] MISSING: {0} -> {1} (ใช้ใน {2})" -f $req.Header, $req.Name, $req.Labs))
  }
}

# 4. Generate READ_FIRST_EXAM_DAY.txt
Write-Host "[4/4] Generating READ_FIRST_EXAM_DAY.txt..." -ForegroundColor Cyan

$missingSection = if ($missingWarnings.Count -gt 0) {
  "*** คำเตือนสำคัญ: ยังขาด Arduino Library ที่ต้องติดตั้งเพิ่มเติมก่อนวันสอบ! ***`r`n" +
  ($missingWarnings -join "`r`n") + "`r`n" +
  "วิธีแก้: เปิด Arduino IDE 2.x -> Library Manager -> ติดตั้งไลบรารีข้างต้น (ในห้องสอบถ้ามีเน็ต หรือเตรียมติดตั้งใส่เครื่องและคัดลอกโฟลเดอร์มาวางใน libraries/ ก่อนวันสอบ)"
} else {
  "[OK] ไลบรารีที่จำเป็นครบทุกรายการในโฟลเดอร์ libraries/ แล้ว!"
}

$copiedLabsText = ($copiedLabs | ForEach-Object { "  - $_" }) -join "`r`n"
$copiedLibsText = if ($copiedLibs.Count -gt 0) { ($copiedLibs | ForEach-Object { "  - $_" }) -join "`r`n" } else { "  (none)" }
$timestamp = (Get-Date).ToString('yyyy-MM-dd HH:mm:ss')

$readmeContent = @"
========================================================================
  DTM67-342 IoMT — OFFLINE EXAM KIT (2-MINUTE EXAM DAY SETUP)
  Exported: $timestamp
========================================================================

1. เปิดคู่มือ & เครื่องมือสอบแบบ 100% OFFLINE (ไม่ต้องใช้เน็ต / ไม่ต้องรันเซิร์ฟเวอร์)
   - ดับเบิลคลิกไฟล์:
       DTM67-342_IoMT_Kit\index.html
   - ห้ามแยกโฟลเดอร์ DTM67-342_IoMT_Kit ออกจากโฟลเดอร์ DTM67-342_Lab*_IoMT
     (ต้องวางอยู่ระดับเดียวกันภายในโฟลเดอร์นี้เพื่อให้สื่อ 3D และโค้ดเปิดได้ครบ)
   - ต้องการปริ้นต์โพย A4: เปิด DTM67-342_IoMT_Kit\cheat_sheet_print.html แล้วกด Ctrl+P

2. คัดลอก Arduino Libraries (ทำครั้งเดียวถ้าใช้คอมพิวเตอร์เครื่องใหม่ในห้องสอบ)
   - คัดลอกทุกโฟลเดอร์ใน:
       libraries\
     ไปวางในโฟลเดอร์ Arduino Sketchbook Libraries ของเครื่อง (ปกติคือ):
       %USERPROFILE%\Documents\Arduino\libraries\
   - จากนั้นปิดแล้วเปิด Arduino IDE 2.x ใหม่

3. ตั้งค่า Arduino IDE 2.x ให้ตรงบอร์ดมาตรฐาน
   - Board : Tools -> Board -> esp8266 -> NodeMCU 1.0 (ESP-12E Module)
   - Port  : Tools -> Port -> COMx (เช็กใน Device Manager; ไดรเวอร์ CH340 / CP2102)
   - Baud  : 115200 baud (ทั้ง Serial Monitor และ Serial Plotter)

4. ขั้นตอนเช็กฮาร์ดแวร์ 30 วินาทีแรกในห้องสอบ
   - เปิดและอัปโหลดไฟล์:
       DTM67-342_IoMT_Kit\arduino_toolbox\00_Diagnostics\Bench_QuickCheck\Bench_QuickCheck.ino
   - เปิด Serial Monitor (115200) แล้วทดสอบส่ง:
       [I] สแกน I2C Address (OLED 0x3C/0x3D, LCD 0x27/0x3F)
       [L] ทดสอบ LED_BUILTIN, LED แดง (D6), LED เขียว (D7), Buzzer (D0)
       [B] ทดสอบปุ่มกด (D5)
       [A] ทดสอบขา Analog A0 (ต้อง <= 3.20V ผ่าน R1 1k + R2 10k)

5. กฎเหล็กความปลอดภัยก่อนจ่ายไฟ
   - ถอดสาย USB และปิดสวิตช์ HW-228 ทุกครั้งก่อนต่อหรือสลับสาย
   - ห้ามจ่ายไฟ 5V เข้าขา A0 หรือ GPIO ของ ESP8266 ตรง ๆ
   - ห้ามต่อ LED ตรงเข้า GPIO โดยไม่มีตัวต้านทาน 220–330 Ohm
   - ใช้ HW-228 เลี้ยงจอ LCD 5V เฉพาะชุดพินซ้าย (5V OUT / GND) + ต่อ Common GND เสมอ
   - Lab 6 (HC-SR04): ขา ECHO ส่ง 5V ห้ามต่อตรงเข้า D6 ต้องผ่าน Voltage Divider R1=2.2kΩ + R2=3.3kΩ (ลดเหลือ 3.0V) เสมอ
   - ระวังขา D5 ชนกันเมื่อรวม DHT11 (Lab 5) + ปุ่มกด ISR (Lab 2) — ใช้ตัวเช็กขาชนใน index.html

------------------------------------------------------------------------
สถานะ Arduino Libraries ในชุด USB นี้:
------------------------------------------------------------------------
$missingSection

โฟลเดอร์ Lab ที่รวมอยู่ในชุดนี้:
$copiedLabsText

โฟลเดอร์ Libraries ที่รวมอยู่ในชุดนี้:
$copiedLibsText
========================================================================
"@

Write-Utf8Text (Join-Path $Destination 'READ_FIRST_EXAM_DAY.txt') $readmeContent

Write-Host ("=== USB Bundle Ready: {0} ===" -f $Destination) -ForegroundColor Green
if ($missingWarnings.Count -gt 0) {
  Write-Host "NOTE: Missing libraries detected (see READ_FIRST_EXAM_DAY.txt):" -ForegroundColor Yellow
  $missingWarnings | ForEach-Object { Write-Host $_ -ForegroundColor Yellow }
}
