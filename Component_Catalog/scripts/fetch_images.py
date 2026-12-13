# -*- coding: utf-8 -*-
"""
Fetch & normalize clean white-background real product photos from open-source
SunFounder documentation (CC/open educational hardware docs), then build a
contact sheet for visual QA.
"""
import concurrent.futures
import io
import json
import os
import re
from urllib.parse import urljoin
import requests
from PIL import Image, ImageOps, ImageDraw

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CATALOG_PATH = os.path.join(ROOT, "data", "components_catalog.json")
IMG_DIR = os.path.join(ROOT, "images")
MANIFEST_PATH = os.path.join(ROOT, "data", "image_sources.json")

HEADERS = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) IoMTComponentCatalog/1.0"
}

USK = "https://docs.sunfounder.com/projects/ultimate-sensor-kit/en/latest/components_basic/"
ESP = "https://docs.sunfounder.com/projects/esp32-starter-kit/en/latest/"
DAV = "https://docs.sunfounder.com/projects/davinci-kit/en/latest/"

# (page_url, preferred_img_index_or_keyword)
SUNFOUNDER_MAP = {
    "dupont-jumper-wires": (USK + "40-component_wires.html", 0),
    "gy-max30102": (USK + "15-component_max30102.html", 0),
    "dht11-module": (DAV + "_shared/component/cpn_dht11_module.html", 0),
    "lm35dz": (DAV + "_shared/component/cpn_transistor.html", 0),  # TO-92 reference, will inspect!
    "water-level-hw038": (USK + "11-component_raindrop.html", 0),
    "ldr-module": (USK + "07-component_photoresistor.html", 0),
    "ldr-bare": (DAV + "_shared/component/cpn_photoresistor.html", 0),
    "ir-flame-photodiode": (USK + "03-component_flame.html", 0),
    "hc-sr04": (USK + "01-component_ultrasonic_module.html", 0),
    "hc-sr501": (USK + "13-component_pir_motion.html", 0),
    "tilt-switch-sw520d": (DAV + "_shared/component/cpn_tilt_switch.html", 0),
    "rfid-rc522": (DAV + "_shared/component/cpn_mfrc522_module.html", 0),
    "oled-ssd1306": (USK + "22-component_oled.html", 0),
    "lcd-1602": (USK + "21-component_i2c_lcd1602.html", 0),
    "dot-matrix-8x8": (DAV + "_shared/component/cpn_led_matrix.html", 0),
    "seven-seg-1digit": (DAV + "_shared/component/cpn_7_segment.html", 0),
    "seven-seg-4digit": (DAV + "_shared/component/cpn_4_digit.html", 0),
    "rgb-led-ky016": (USK + "24-component_rgb.html", 0),
    "led-5mm-colors": (DAV + "_shared/component/cpn_led.html", 0),
    "servo-sg90": (DAV + "_shared/component/cpn_servo_sg90.html", 0),
    "stepper-28byj48": (DAV + "_shared/component/cpn_stepper_motor.html", 0),
    "driver-uln2003": (DAV + "_shared/component/cpn_stepper_motor.html", 1),
    "active-buzzer": (DAV + "_shared/component/cpn_buzzer.html", 0),
    "passive-buzzer": (DAV + "_shared/component/cpn_buzzer.html", 1),
    "keypad-4x4-tactile": (DAV + "_shared/component/cpn_keypad.html", 0),
    "tactile-button-cap": (DAV + "_shared/component/cpn_button.html", 0),
    "potentiometer-b10k": (DAV + "_shared/component/cpn_potentiometer.html", 0),
    "ic-74hc595": (DAV + "_shared/component/cpn_74hc595.html", 0),
    "resistors-assorted": (DAV + "_shared/component/cpn_resistor.html", 0),
    "bag-left-joystick-relay": (USK + "19-component_joystick.html", 0),
    "bag-right-rtc-ds1302": (USK + "16-component_rtc_ds1302.html", 0),
}


def extract_page_images(page_url):
    r = requests.get(page_url, headers=HEADERS, timeout=(5, 10))
    r.raise_for_status()
    raw = re.findall(r'src="([^"]*_images/[^"]+\.(?:png|jpg|jpeg))"', r.text, re.I)
    seen = []
    for src in raw:
        full = urljoin(page_url, src)
        low = full.lower()
        if any(b in low for b in ["logo", "icon", "pinout", "schematic", "symbol", "circuit", "diagram", "dimension"]):
            continue
        if full not in seen:
            seen.append(full)
    return seen


def normalize_to_canvas(img_bytes, out_path, size=(640, 480)):
    im = Image.open(io.BytesIO(img_bytes))
    im = ImageOps.exif_transpose(im)
    if im.mode in ("RGBA", "LA") or (im.mode == "P" and "transparency" in im.info):
        im = im.convert("RGBA")
        bg = Image.new("RGBA", im.size, (255, 255, 255, 255))
        bg.paste(im, mask=im.split()[3])
        im = bg.convert("RGB")
    else:
        im = im.convert("RGB")

    pad_w, pad_h = int(size[0] * 0.88), int(size[1] * 0.86)
    im.thumbnail((pad_w, pad_h), Image.Resampling.LANCZOS)
    canvas = Image.new("RGB", size, (255, 255, 255))
    x = (size[0] - im.width) // 2
    y = (size[1] - im.height) // 2
    canvas.paste(im, (x, y))
    canvas.save(out_path, "JPEG", quality=92, optimize=True)


def make_contact_sheet(items, out_path):
    cols = 6
    rows = (len(items) + cols - 1) // cols
    tw, th = 260, 220
    sheet = Image.new("RGB", (cols * tw, rows * th), (240, 244, 248))
    draw = ImageDraw.Draw(sheet)
    for idx, item in enumerate(items):
        r, c = divmod(idx, cols)
        x0, y0 = c * tw, r * th
        p = os.path.join(IMG_DIR, item["imageFile"])
        draw.rectangle([x0 + 4, y0 + 4, x0 + tw - 4, y0 + th - 4], fill=(255, 255, 255), outline=(203, 213, 225))
        if os.path.exists(p):
            im = Image.open(p)
            im.thumbnail((tw - 16, th - 46), Image.Resampling.LANCZOS)
            sheet.paste(im, (x0 + (tw - im.width) // 2, y0 + 8))
        else:
            draw.text((x0 + 70, y0 + 85), "MISSING", fill=(220, 38, 38))
        label = f"#{item['order']:02d} {item['id'][:25]}"
        draw.text((x0 + 10, y0 + th - 28), label, fill=(15, 23, 42))
    sheet.save(out_path, "JPEG", quality=90)


def main():
    os.makedirs(IMG_DIR, exist_ok=True)
    # Remove any bad old Wikimedia images first so we start clean
    for fn in os.listdir(IMG_DIR):
        if fn.endswith(".jpg"):
            os.remove(os.path.join(IMG_DIR, fn))

    with open(CATALOG_PATH, "r", encoding="utf-8") as f:
        catalog = json.load(f)

    # Fetch unique pages in parallel
    unique_pages = sorted(set(v[0] for v in SUNFOUNDER_MAP.values()))
    page_images = {}
    with concurrent.futures.ThreadPoolExecutor(max_workers=8) as ex:
        fut_map = {ex.submit(extract_page_images, u): u for u in unique_pages}
        for fut in concurrent.futures.as_completed(fut_map):
            u = fut_map[fut]
            try:
                page_images[u] = fut.result()
            except Exception as e:
                print(f"[PAGE ERR] {u}: {e}")
                page_images[u] = []

    manifest = {}
    missing = []

    def fetch_one(item):
        cid = item["id"]
        if cid not in SUNFOUNDER_MAP:
            return cid, None, "not_in_map"
        page_url, idx = SUNFOUNDER_MAP[cid]
        imgs = page_images.get(page_url, [])
        if not imgs:
            return cid, None, "no_imgs_on_page"
        img_url = imgs[idx] if idx < len(imgs) else imgs[0]
        r = requests.get(img_url, headers=HEADERS, timeout=(5, 12))
        r.raise_for_status()
        out_path = os.path.join(IMG_DIR, item["imageFile"])
        normalize_to_canvas(r.content, out_path)
        return cid, {
            "source": "SunFounder Open Documentation",
            "page": page_url,
            "url": img_url,
            "all_candidates": imgs[:5],
        }, "ok"

    with concurrent.futures.ThreadPoolExecutor(max_workers=8) as ex:
        futs = [ex.submit(fetch_one, item) for item in catalog["items"]]
        for fut in concurrent.futures.as_completed(futs):
            cid, info, status = fut.result()
            if status == "ok":
                manifest[cid] = info
                print(f"[OK]   {cid:26s} <- {os.path.basename(info['url'])}")
            else:
                missing.append(cid)
                print(f"[MISS] {cid:26s} ({status})")

    with open(MANIFEST_PATH, "w", encoding="utf-8") as f:
        json.dump(manifest, f, ensure_ascii=False, indent=2)

    cs_path = os.path.join(ROOT, "data", "_contact_sheet.jpg")
    make_contact_sheet(catalog["items"], cs_path)
    print(f"\nFetched: {len(manifest)}/{len(catalog['items'])}. Missing: {missing}")


if __name__ == "__main__":
    main()
