// TanPlanet Smart Astro Calendar — จอหลัก
// Wi-Fi (captive portal) → GET /api/device-summary → เรนเดอร์การ์ดภาษาไทยด้วย LVGL 9
// build: pio run -e esp32_035_lvgl -t upload --upload-port /dev/cu.usbserial-120

#include <Arduino.h>
#include <lvgl.h>
#include <TFT_eSPI.h>
#include <XPT2046_Touchscreen.h>
#include <WiFi.h>
#include <WiFiManager.h>
#include <HTTPClient.h>
#include <WiFiClientSecure.h>
#include <ESPmDNS.h>
#include <ArduinoJson.h>
#include <Preferences.h>
#include <time.h>
#include <sys/time.h>
#include <mbedtls/base64.h>
#include <algorithm>
#include <esp_task_wdt.h>
// URL จริง (Funnel + key) อยู่ไฟล์นี้ — gitignored เพราะ repo public · ไม่มีไฟล์ก็ใช้ค่าใน platformio.ini
#if __has_include("device_url.h")
#include "device_url.h"
#endif

#include "icons/weather_icons.h"
#include "pomodoro_sched.h"

// มาสคอต Claude — โค้ดสร้างรูปยกมาจาก tamaclaude (MIT) ดู tamaclaude/README.md
extern "C" {
#include "tamaclaude/ct_mascot.h"
}

LV_FONT_DECLARE(thai14);
LV_FONT_DECLARE(thai18);
LV_FONT_DECLARE(thai22);
LV_FONT_DECLARE(thai36);
LV_FONT_DECLARE(clock48);

// design tokens — ปรับที่นี่ที่เดียวทั้งจอ
static const uint32_t C_BG = 0x0A0F1F;      // พื้นจอ
static const uint32_t C_HERO = 0x121B36;    // แถบบน
static const uint32_t C_CARD = 0x161F3C;    // การ์ด
static const uint32_t C_GRID = 0x223056;    // เส้นตาราง (ต้องจางกว่าเส้นข้อมูลเสมอ)
static const uint32_t C_TEXT = 0xF2F5FF;
static const uint32_t C_MUTED = 0x8492BC;
static const uint32_t C_UP = 0x4ADE80;
static const uint32_t C_WARN = 0xFBBF24;
static const uint32_t C_DOWN = 0xF87171;

static TFT_eSPI tft;
// ponytail: touch แชร์สาย SPI 12/13/14 กับจอ — ห้ามสร้าง SPIClass ใหม่ ไม่งั้นจอตายสนิท
static XPT2046_Touchscreen touch(TOUCH_CS_PIN, TOUCH_IRQ_PIN);

// ponytail: 32 บรรทัด (30KB) — ยิ่งใหญ่ยิ่ง flush น้อยครั้ง จอลื่นขึ้น
// เพดานคือ DRAM: 40 บรรทัดล้น 7KB — 32 คือค่ามากสุดที่ลงได้พร้อม WiFi stack
static const uint32_t kBufPixels = 480 * 32;
static uint8_t drawBuf[kBufPixels * 2];

static lv_obj_t* headValue;
static lv_obj_t* headDetail;
static lv_obj_t* busyRing;
static lv_obj_t* heroWeather;
static lv_obj_t* heroLunar;
static lv_obj_t* cardList;
static lv_obj_t* detailView;
static lv_obj_t* detailBody;
static lv_obj_t* detailTitle;
static lv_obj_t* detailValue;
static lv_obj_t* detailText;

// ponytail: ไม่มี LDR บนบอร์ด — หรี่จอตามเวลาแทน ปรับ 2 ตัวนี้ถ้าอยากได้ช่วงอื่น
static const int kNightStartHour = 22;
static const int kNightEndHour = 6;
static const uint8_t kBacklightDay = 255;
static const uint8_t kBacklightNight = 60;

static const char* kThaiDays[] = {"อาทิตย์", "จันทร์", "อังคาร", "พุธ",
                                  "พฤหัสบดี", "ศุกร์", "เสาร์"};
static const char* kThaiMonths[] = {"ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.",
                                    "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."};

// ข้อมูลสำหรับวาดกราฟในหน้า detail — เก็บเฉพาะตัวเลขที่ใช้จริง ไม่เก็บ JSON ทั้งก้อน
enum VizKind : uint8_t { VIZ_NONE, VIZ_TOKENS, VIZ_HOURLY, VIZ_SCORE, VIZ_PRICE, VIZ_CALENDAR, VIZ_SAJU, VIZ_CLAUDE };
struct CardViz {
  VizKind kind = VIZ_NONE;
  float v[24] = {0};
  char lbl[6][28] = {{0}};
  uint8_t n = 0;
  char ticker[8] = {0};
  float changePct = 0;
  int8_t logoIdx = -1;  // -2 = ใช้ stockLogoDsc (ตัวที่ดึงมาตอนกดเลื่อน)

  // กราฟย่อบนหน้าการ์ด — spark = เส้นแนวโน้ม, gauge = สัดส่วนเทียบเพดาน
  bool isMarket = false;  // การ์ด Market Focus เท่านั้นที่มีรายชื่อให้เลื่อน
  bool isGauge = false;
  float spark[24] = {0};
  uint8_t sparkN = 0;
  float gaugeVal = 0, gaugeMax = 0;
  float quotaPct = -1, quotaWeekPct = -1;
  int quotaMinutes = 0, quotaWeekMinutes = 0;
  char gaugeUnit[12] = {0};
  uint32_t accent = 0x8492BC;
};

// อากาศมีการ์ดเดียวเสมอ — เก็บก้อนเดียวแยกไว้ ดีกว่าบวม cardViz[] ทั้ง 14 ช่อง
struct WeatherViz {
  char hourLbl[8][8] = {{0}};
  uint8_t hourRain[8] = {0};
  uint8_t hourN = 0;
  int nowTemp = 0, nowRain = 0, nowHum = 0, nowWind = 0;
  uint16_t nowCode = 0;
  char nowCond[40] = {0};
  char fcDay[8][10] = {{0}};
  int8_t fcHi[8] = {0}, fcLo[8] = {0};
  uint16_t fcCode[8] = {0};
  uint8_t fcN = 0;
};
static WeatherViz gWeather;

// พลังงานรายยามแบบสาจู — 12 ยาม ระดับ 0 ระวัง / 1 ท้าทาย / 2 พลังดี
struct SajuViz {
  uint8_t lv[12] = {0};
  uint8_t hr[12] = {0};
  uint8_t nowH = 99;
  uint8_t n = 0;
};
static SajuViz gSaju;

// สถานะ Claude Code สด — มาสคอตอ่านจากตรงนี้ว่าจะทำท่าไหน
enum ClaudeState : uint8_t { CL_NONE, CL_BUSY, CL_WAITING, CL_IDLE };
struct ClaudeViz {
  ClaudeState state = CL_NONE;
  char tool[24] = {0};
  char project[32] = {0};
  uint8_t live = 0;
};
static ClaudeViz gClaude;

// โควตาที่แย่ที่สุดที่อยู่บนจอตอนนี้ (session หรือ 7 วัน) — มาสคอตเอาไปกำหนดจังหวะ
// ติดลบ = ยังไม่รู้ ไม่ใช่ศูนย์ และไม่ใช่เหตุให้ทำท่าเหนื่อย
static float gQuotaWorst = -1;

// รายชื่อหุ้นใน Market Focus ไว้กด ◀ ▶ เลื่อนดูในหน้า detail
// โลโก้ของตัวที่ดึงมาทีหลังใช้บัฟเฟอร์แยก ไม่ไปแย่งช่องกับโลโก้ของการ์ดบนหน้าแรก
struct MarketViz {
  char tickers[6][8] = {{0}};
  uint8_t n = 0, cur = 0;
};
static MarketViz gMarket;
static CardViz gStockCur;
static bool gStockPaging = false;
static uint8_t stockLogoBuf[28 * 28 * 2];
static lv_image_dsc_t stockLogoDsc;

// ปฏิทินเดือนปัจจุบัน — backend ส่งวันพระ/วันหยุดมาครบทั้งเดือนอยู่แล้ว
struct CalMonth {
  int y = 0, m = 0, today = 0;
  uint32_t buddhaMask = 0;  // บิตที่ n = วันพระวันที่ n (1-31) เก็บเป็น mask ไม่ต้องวนหา
  uint8_t holidayDay[6] = {0};
  char holidayLbl[6][128] = {{0}};
  uint8_t holidayN = 0;

  // นัดจากปฏิทินภายนอก (ตารางแข่ง ฯลฯ) — จุดสีต่อฟีด
  uint8_t evDay[16] = {0};
  uint8_t evFeed[16] = {0};
  char evTime[16][6] = {{0}};
  char evLabel[16][56] = {{0}};
  uint8_t evN = 0;
  uint32_t feedColor[4] = {0x4ADE80, 0xF472B6, 0xA78BFA, 0x22D3EE};
  int8_t sajuLv[32];  // -1 = ไม่ได้ตั้งวันเกิด จึงไม่มีระดับพลัง

  // นัดถัดไป — การ์ดวาดฟ้าของชั่วโมงนั้นเป็นพื้น แล้วนับถอยหลังจาก nextAt
  uint32_t nextAt = 0;      // epoch วินาที · 0 = ไม่มีนัด
  char nextTime[8] = {0};   // "" = นัดทั้งวัน
  char nextLabel[128] = {0};  // ไทย 40 ตัว = 120 ไบต์ — backend ตัดมาให้พอดีแล้ว
};
static CalMonth gCal;

// โลโก้หุ้นมาเป็น RGB565 ดิบ 28x28 จาก backend (ESP32 decode PNG เองไม่ไหว)
static const int kLogoPx = 28;
static const int kMaxLogos = 4;
static uint8_t logoBuf[kMaxLogos][kLogoPx * kLogoPx * 2];
static lv_image_dsc_t logoDsc[kMaxLogos];
static int logoUsed = 0;
static const int kMaxCards = 14;
static CardViz cardViz[kMaxCards];
static int cardCount = 0;

static uint32_t lastFetch = 0;
static uint32_t kRefreshMs = 5UL * 60UL * 1000UL;  // หลังบ้านสั่งเปลี่ยนได้ ไม่ต้อง flash

// ความสว่าง: หลังบ้านคุมทั้งค่ากลางวัน/กลางคืนและช่วงเวลา
static int briDay = kBacklightDay, briNight = kBacklightNight;
static int nightStartMin = 22 * 60, nightEndMin = 6 * 60 + 30;
static const uint32_t kRetryMs = 30UL * 1000UL;  // ดึงพลาดแล้วรอ 5 นาทีนานเกินไป

// ponytail: flush เอง — LV_USE_TFT_ESPI สร้าง TFT_eSPI ซ้อนอีกตัวแล้ว pixel ไม่ออกจอ
static volatile bool flushing = false;
static void flushCb(lv_display_t* disp, const lv_area_t* area, uint8_t* px_map) {
  flushing = true;
  uint32_t w = area->x2 - area->x1 + 1;
  uint32_t h = area->y2 - area->y1 + 1;
  tft.startWrite();
  tft.setAddrWindow(area->x1, area->y1, w, h);
  tft.pushColors((uint16_t*)px_map, w * h, true);
  tft.endWrite();
  flushing = false;
  lv_display_flush_ready(disp);
}

// ค่าคาลิเบรตทัช เก็บถาวรใน NVS — แตะจอค้างไว้ตอนเปิดเครื่องเพื่อคาลิเบรตใหม่
struct TouchCal {
  bool swapAxes;
  int32_t xMin, xMax, yMin, yMax;
} static cal = {false, 200, 3800, 200, 3800};

static Preferences prefs;
// ค่าคาลิเบรตเก่ามาจากอัลกอริทึมที่เพี้ยน — ผูกเวอร์ชันไว้ ของเก่าจะถูกบังคับทำใหม่
static const int kCalVersion = 3;

// แตะตอนจอดับ (กลางคืนตั้งความสว่าง 0) = ปลุกจอชั่วคราว — แตะแรกกินทิ้ง ไม่ให้ไปกดปุ่มบนจอที่มองไม่เห็น
static const uint32_t kWakeMs = 30000;
static uint32_t wakeUntil = 0;
static bool screenDark = false;

static void touchRead(lv_indev_t*, lv_indev_data_t* data) {
  // ทัชกับจอใช้สาย SPI เส้นเดียวกัน — อ่านทัชระหว่างจอวาดอยู่ = แย่ง bus แล้วสะดุด
  static lv_indev_state_t lastState = LV_INDEV_STATE_RELEASED;
  static lv_point_t lastPoint = {0, 0};
  if (flushing) {
    data->state = lastState;
    data->point = lastPoint;
    return;
  }
  if (!touch.touched()) {
    data->state = lastState = LV_INDEV_STATE_RELEASED;
    return;
  }
  if (screenDark) {
    wakeUntil = millis() + kWakeMs;
    screenDark = false;
    ledcWrite(1, briDay);
    while (touch.touched()) delay(10);  // รอปล่อยนิ้ว — ไม่งั้นรอบถัดไปจะนับเป็นการกด
    data->state = lastState = LV_INDEV_STATE_RELEASED;
    return;
  }
  TS_Point p = touch.getPoint();
  int32_t rx = cal.swapAxes ? p.y : p.x;
  int32_t ry = cal.swapAxes ? p.x : p.y;
  data->point.x = map(constrain(rx, min(cal.xMin, cal.xMax), max(cal.xMin, cal.xMax)),
                      cal.xMin, cal.xMax, 0, 479);
  data->point.y = map(constrain(ry, min(cal.yMin, cal.yMax), max(cal.yMin, cal.yMax)),
                      cal.yMin, cal.yMax, 0, 319);
  data->point.x = constrain(data->point.x, 0, 479);
  data->point.y = constrain(data->point.y, 0, 319);
  data->state = lastState = LV_INDEV_STATE_PRESSED;
  lastPoint = data->point;
}

// รอแตะแล้วคืนค่า raw แบบ median — ค่าเฉลี่ยพังง่ายเพราะตอนนิ้วแตะ/ปล่อย
// แรงกดยังไม่นิ่ง ค่าจะกระโดด ทำให้จุดคาลิเบรตเพี้ยนไปหลายสิบพิกเซล
static bool readRawPoint(int32_t& rx, int32_t& ry, uint32_t timeoutMs = 12000) {
  uint32_t start = millis();
  while (millis() - start < timeoutMs) {
    if (!touch.touched()) { delay(10); continue; }

    int32_t xs[48], ys[48];
    int n = 0;
    while (touch.touched() && n < 48) {
      TS_Point p = touch.getPoint();
      if (p.z > 400) {  // ทิ้งตัวอย่างตอนแรงกดยังเบา ค่าเพี้ยนมาก
        xs[n] = p.x;
        ys[n] = p.y;
        n++;
      }
      delay(8);
    }
    if (n < 8) continue;  // แตะแวบเดียว ไม่พอเชื่อถือ

    std::sort(xs, xs + n);
    std::sort(ys, ys + n);
    rx = xs[n / 2];
    ry = ys[n / 2];
    while (touch.touched()) delay(10);  // รอปล่อยนิ้วก่อนไปจุดถัดไป
    return true;
  }
  return false;
}

static void drawTarget(int x, int y, int step) {
  tft.fillScreen(TFT_BLACK);
  tft.drawLine(x - 20, y, x + 20, y, TFT_CYAN);
  tft.drawLine(x, y - 20, x, y + 20, TFT_CYAN);
  tft.drawCircle(x, y, 12, TFT_CYAN);
  tft.fillCircle(x, y, 3, TFT_WHITE);
  tft.setTextColor(TFT_WHITE, TFT_BLACK);
  tft.drawString("TOUCH CALIBRATION", 120, 120, 4);
  char msg[48];
  snprintf(msg, sizeof(msg), "press center of cross  %d/4", step);
  tft.drawString(msg, 120, 150, 2);
  tft.drawString("hold until it moves", 120, 170, 2);
}

// 4 มุม แล้วเฉลี่ยคู่ตรงข้าม — ทนกว่า 3 จุดเพราะความเพี้ยนที่มุมหนึ่งถูกหักล้าง
static void calibrateTouch() {
  const int32_t m = 34;
  const int32_t sx[4] = {m, 479 - m, m, 479 - m};
  const int32_t sy[4] = {m, m, 319 - m, 319 - m};
  int32_t rx[4], ry[4];

  for (int i = 0; i < 4; i++) {
    drawTarget(sx[i], sy[i], i + 1);
    if (!readRawPoint(rx[i], ry[i])) return;
    delay(250);
  }

  // ขอบซ้าย-ขวาของจอ = ค่าเฉลี่ยของสองจุดในคอลัมน์เดียวกัน
  int32_t leftX = (rx[0] + rx[2]) / 2, rightX = (rx[1] + rx[3]) / 2;
  int32_t topY = (ry[0] + ry[1]) / 2, botY = (ry[2] + ry[3]) / 2;

  // แกนสลับไหม: ถ้าขยับตามแนวนอนแล้ว raw y เปลี่ยนมากกว่า raw x แสดงว่าสลับ
  cal.swapAxes = abs((ry[1] + ry[3]) / 2 - (ry[0] + ry[2]) / 2) > abs(rightX - leftX);
  if (cal.swapAxes) {
    int32_t t1 = leftX, t2 = rightX;
    leftX = topY; rightX = botY; topY = t1; botY = t2;
  }

  // ยืดจากจุดที่แตะ (34..445) ออกไปถึงขอบจอจริง (0..479)
  double sxSpan = (double)(rightX - leftX) / (sx[1] - sx[0]);
  double sySpan = (double)(botY - topY) / (sy[2] - sy[0]);
  cal.xMin = leftX - (int32_t)(m * sxSpan);
  cal.xMax = cal.xMin + (int32_t)(479 * sxSpan);
  cal.yMin = topY - (int32_t)(m * sySpan);
  cal.yMax = cal.yMin + (int32_t)(319 * sySpan);

  prefs.begin("tanplanet", false);
  prefs.putBool("swap", cal.swapAxes);
  prefs.putInt("xMin", cal.xMin);
  prefs.putInt("xMax", cal.xMax);
  prefs.putInt("yMin", cal.yMin);
  prefs.putInt("yMax", cal.yMax);
  prefs.putInt("calv", kCalVersion);
  prefs.end();

  Serial.printf("touch cal: swap=%d x[%d..%d] y[%d..%d]\n",
                cal.swapAxes, cal.xMin, cal.xMax, cal.yMin, cal.yMax);

  // ตรวจงานตัวเอง: ให้แตะเป้ากลางจอ แล้ววัดว่าห่างจากจุดจริงเท่าไร
  tft.fillScreen(TFT_BLACK);
  tft.drawLine(220, 160, 260, 160, TFT_GREEN);
  tft.drawLine(240, 140, 240, 180, TFT_GREEN);
  tft.setTextColor(TFT_WHITE, TFT_BLACK);
  tft.drawString("verify: press center", 130, 200, 4);
  int32_t vx, vy;
  if (readRawPoint(vx, vy, 15000)) {
    int32_t ax = cal.swapAxes ? vy : vx, ay = cal.swapAxes ? vx : vy;
    int gotX = map(ax, cal.xMin, cal.xMax, 0, 479);
    int gotY = map(ay, cal.yMin, cal.yMax, 0, 319);
    int err = abs(gotX - 240) + abs(gotY - 160);
    Serial.printf("verify: got (%d,%d) เป้า (240,160) คลาด %d px\n", gotX, gotY, err);
    tft.fillScreen(TFT_BLACK);
    tft.setTextColor(err <= 30 ? TFT_GREEN : TFT_ORANGE, TFT_BLACK);
    char r[48];
    snprintf(r, sizeof(r), err <= 30 ? "OK  error %d px" : "off by %d px - redo if bad", err);
    tft.drawString(r, 110, 150, 4);
    delay(1400);
  }
  tft.fillScreen(TFT_BLACK);
}

static void loadTouchCal() {
  prefs.begin("tanplanet", true);
  bool has = prefs.isKey("xMin") && prefs.getInt("calv", 1) == kCalVersion;
  if (has) {
    cal.swapAxes = prefs.getBool("swap", false);
    cal.xMin = prefs.getInt("xMin", 200);
    cal.xMax = prefs.getInt("xMax", 3800);
    cal.yMin = prefs.getInt("yMin", 200);
    cal.yMax = prefs.getInt("yMax", 3800);
  }
  prefs.end();
  Serial.printf("touch cal %s: swap=%d x[%d..%d] y[%d..%d]\n",
                has ? "loaded" : "default", cal.swapAxes, cal.xMin, cal.xMax, cal.yMin, cal.yMax);

  // แตะจอค้างไว้ตอนเปิดเครื่อง = คาลิเบรตใหม่ (หรือยังไม่เคยคาลิเบรตเลย)
  if (!has || touch.touched()) calibrateTouch();
}

// LVGL ไม่ทำ Thai mark stacking — วรรณยุกต์ที่ตามหลังสระบนจะซ้อนทับกัน ("ตั้ง" พัง)
// สลับเป็นวรรณยุกต์ชุดยกสูงใน PUA ที่ tools/make_thai_font.py ฝังไว้ในฟอนต์
static bool isUpperVowel(uint32_t cp) {
  return cp == 0x0E31 || (cp >= 0x0E34 && cp <= 0x0E37) || cp == 0x0E4D || cp == 0x0E47;
}

// ฟอนต์มีเฉพาะ ASCII, ไทย, PUA วรรณยุกต์ยกสูง และสัญลักษณ์ 6 ตัวที่ backend ใช้จริง
// ที่เหลือ (emoji ☀ 🌘 🔥, variation selector) ทิ้งไป — วาดไม่ได้อยู่ดี โชว์เป็นกล่องยิ่งแย่
static bool isRenderable(uint32_t cp) {
  if (cp >= 0x20 && cp <= 0x7E) return true;
  if (cp >= 0x0E00 && cp <= 0x0E7F) return true;
  if (cp >= 0xF70A && cp <= 0xF70E) return true;
  switch (cp) {
    case 0x00B0: case 0x00B7: case 0x2013:
    case 0x2014: case 0x2026: case 0x2192:
      return true;
  }
  return cp == '\n';
}

static String thaiFix(const char* src) {
  String out;
  if (!src) return out;
  out.reserve(strlen(src) + 8);
  uint32_t prev = 0;
  const uint8_t* p = (const uint8_t*)src;
  while (*p) {
    uint32_t cp;
    int len;
    if (*p < 0x80) {
      cp = *p; len = 1;
    } else if ((*p & 0xE0) == 0xC0 && p[1]) {
      cp = ((*p & 0x1F) << 6) | (p[1] & 0x3F); len = 2;
    } else if ((*p & 0xF0) == 0xE0 && p[1] && p[2]) {
      cp = ((*p & 0x0F) << 12) | ((p[1] & 0x3F) << 6) | (p[2] & 0x3F); len = 3;
    } else if ((*p & 0xF8) == 0xF0 && p[1] && p[2] && p[3]) {
      // emoji อยู่ในช่วง 4 ไบต์ — ถ้าไม่กินให้ครบ จะแตกเป็นกล่อง 4 ใบ
      cp = ((*p & 0x07) << 18) | ((p[1] & 0x3F) << 12) | ((p[2] & 0x3F) << 6) | (p[3] & 0x3F);
      len = 4;
    } else {
      cp = *p; len = 1;
    }

    // สระอำ (ำ) มีนิคหิตอยู่ข้างบนเหมือนสระบน — วรรณยุกต์ที่มาก่อนมันต้องยกสูงด้วย ("ค่ำ")
    uint32_t next = 0;
    {
      const uint8_t* q = p + len;
      if (*q) {
        if (*q < 0x80) next = *q;
        else if ((*q & 0xE0) == 0xC0 && q[1]) next = ((*q & 0x1F) << 6) | (q[1] & 0x3F);
        else if ((*q & 0xF0) == 0xE0 && q[1] && q[2])
          next = ((*q & 0x0F) << 12) | ((q[1] & 0x3F) << 6) | (q[2] & 0x3F);
      }
    }

    if (!isRenderable(cp)) {
      p += len;
      continue;  // ทิ้ง emoji / อักขระที่ฟอนต์ไม่มี (prev ไม่ต้องอัปเดต)
    }

    uint32_t outCp = cp;
    if (cp >= 0x0E48 && cp <= 0x0E4C && (isUpperVowel(prev) || next == 0x0E33)) {
      outCp = cp - 0x0E48 + 0xF70A;
    }

    if (outCp < 0x80) {
      out += (char)outCp;
    } else if (outCp < 0x800) {
      out += (char)(0xC0 | (outCp >> 6));
      out += (char)(0x80 | (outCp & 0x3F));
    } else {
      out += (char)(0xE0 | (outCp >> 12));
      out += (char)(0x80 | ((outCp >> 6) & 0x3F));
      out += (char)(0x80 | (outCp & 0x3F));
    }

    prev = cp;
    p += len;
  }
  return out;
}

static void setThaiText(lv_obj_t* label, const char* text) {
  lv_label_set_text(label, thaiFix(text).c_str());
}

// ตัดข้อความให้พอดีความกว้างจริง แล้วต่อ "..." — ปล่อยให้ LVGL จัดการเองมันขึ้นบรรทัดใหม่ไปทับของอื่น
// ถอยทีละตัวอักษร UTF-8 (ห้าม pop_back เดี่ยวๆ เพราะไทยเป็น 3 ไบต์)
static void setThaiTextFit(lv_obj_t* label, const char* text, const lv_font_t* font, int32_t maxW) {
  String s = thaiFix(text);
  lv_point_t sz;
  lv_text_get_size(&sz, s.c_str(), font, 0, 0, LV_COORD_MAX, LV_TEXT_FLAG_EXPAND);
  while (sz.x > maxW && s.length() > 0) {
    do { s.remove(s.length() - 1); } while (s.length() > 0 && (static_cast<uint8_t>(s[s.length() - 1]) & 0xC0) == 0x80);
    lv_text_get_size(&sz, (s + "...").c_str(), font, 0, 0, LV_COORD_MAX, LV_TEXT_FLAG_EXPAND);
    if (sz.x <= maxW) { s += "..."; break; }
  }
  lv_label_set_text(label, s.c_str());
}

static uint32_t toneColor(const char* tone) {
  if (!tone) return 0x8B95B5;
  if (!strcmp(tone, "ok")) return 0x4ADE80;
  if (!strcmp(tone, "warn")) return 0xFBBF24;
  if (!strcmp(tone, "alert")) return 0xF87171;
  return 0x8B95B5;
}

// แตะการ์ด → กางรายละเอียดเต็มจอ; แตะที่ไหนก็ได้เพื่อปิด
// ponytail: อ่านข้อความจาก label ลูกของการ์ดเอง ไม่ต้องเก็บ state ซ้ำอีกชุด
static lv_obj_t* vizBox = nullptr;
static lv_obj_t* skyBg = nullptr;  // ฟ้าเต็มหน้าใต้ทุกอย่างในหน้า detail ของวัน

// กล่องโปร่งไม่มีขอบ ไม่เลื่อน — ใช้เป็นโครงวางของอย่างเดียว
static lv_obj_t* plainBox(lv_obj_t* parent, int w, int h) {
  lv_obj_t* box = lv_obj_create(parent);
  lv_obj_set_size(box, w, h);
  lv_obj_set_style_bg_opa(box, LV_OPA_TRANSP, 0);
  lv_obj_set_style_border_width(box, 0, 0);
  lv_obj_set_style_pad_all(box, 0, 0);
  lv_obj_remove_flag(box, LV_OBJ_FLAG_SCROLLABLE);
  lv_obj_add_flag(box, LV_OBJ_FLAG_EVENT_BUBBLE);  // แตะตรงไหนก็ปิดหน้าได้เหมือนเดิม
  return box;
}

static const int kNavW = 64, kBodyW = 480 - kNavW;
static const int kGraphW = kBodyW - 32, kGraphH = 72, kGraphTop = 20;

// สีแถบโควตา — แดงทันทีที่ใช้ "เร็วกว่าเข็มนาฬิกา" ไม่ต้องรอถึงเกณฑ์ %
// (สูตรจาก tamaclaude: usage_bar_color) "60% ตอนเหลือเวลาอีกครึ่ง" เป็นปัญหา
// คนละแบบกับ "60% ตอนหมดเวลาพอดี" — เกณฑ์ % อย่างเดียวแยกสองอย่างนี้ไม่ออก
static uint32_t quotaBarColor(float pct, int minutesLeft, int windowMin) {
  if (pct < 0) return C_MUTED;
  if (minutesLeft > 0 && windowMin > 0) {
    int elapsed = windowMin - minutesLeft;
    elapsed = constrain(elapsed, 0, windowMin);
    if (pct * windowMin > (float)elapsed * 100) return C_DOWN;  // ใช้นำเวลา = เตือน
  }
  return pct >= 85 ? C_DOWN : pct >= 60 ? C_WARN : C_UP;
}

// หนึ่งแถวโควตา: % ตัวโต · เวลารีเซ็ต · ป้ายชื่อรอบ · แถบยาว + ขีดบอกจังหวะที่ควรใช้
// เลย์เอาต์ตาม tamaclaude (ct_ui.c: build_usage/layout_usage)
static void drawQuotaRow(lv_obj_t* parent, float pct, int minutesLeft, int windowMin,
                         const char* label, uint32_t pillCol) {
  // 66 = เลข %(thai36 สูง ~40) + ช่องหายใจ 10 + ราง 10 + ขอบล่าง 6
  // เตี้ยกว่านี้เลขจะนั่งทับรางทันที — thai36 สูงกว่า montserrat_24 ของต้นฉบับ
  const int rowW = kGraphW;
  lv_obj_t* row = plainBox(parent, rowW, 66);

  const uint32_t col = quotaBarColor(pct, minutesLeft, windowMin);
  const bool known = pct >= 0;

  lv_obj_t* num = lv_label_create(row);
  lv_obj_set_style_text_font(num, &thai36, 0);
  lv_obj_set_style_text_color(num, lv_color_hex(col), 0);
  if (known) lv_label_set_text_fmt(num, "%d%%", (int)(pct + 0.5f));
  else lv_label_set_text(num, "--%");  // ไม่รู้ = ขีด ไม่ใช่ 0 ที่ดูเหมือนข้อมูลจริง
  lv_obj_align(num, LV_ALIGN_TOP_LEFT, 0, 0);

  // เวลารีเซ็ตเกาะขอบขวาของเลข % ไม่ใช่พิกัดตายตัว — เลขสองหลักกับสามหลักกว้างไม่เท่ากัน
  lv_obj_t* reset = lv_label_create(row);
  lv_obj_set_style_text_font(reset, &thai18, 0);
  lv_obj_set_style_text_color(reset, lv_color_hex(C_MUTED), 0);
  // "รีเซ็ตอีก" ยาวกว่า "Resets in" ของต้นฉบับพอที่จะมุดใต้ pill — ตัดคำเหลือ "อีก"
  // pill บอกอยู่แล้วว่ากำลังอ่านรอบไหน คำเต็มไม่ได้เพิ่มความหมาย
  char buf[40];
  if (minutesLeft <= 0) snprintf(buf, sizeof(buf), " ");
  else if (minutesLeft >= 1440)
    snprintf(buf, sizeof(buf), "อีก %d วัน %d ชม.", minutesLeft / 1440, (minutesLeft % 1440) / 60);
  else if (minutesLeft >= 60)
    snprintf(buf, sizeof(buf), "อีก %d ชม. %02d นาที", minutesLeft / 60, minutesLeft % 60);
  else
    snprintf(buf, sizeof(buf), "อีก %d นาที", minutesLeft);
  setThaiText(reset, buf);
  lv_obj_update_layout(num);  // ต้องบังคับคิดขนาดใหม่ ไม่งั้นเกาะความกว้างของเฟรมก่อน
  lv_obj_align_to(reset, num, LV_ALIGN_OUT_RIGHT_MID, 12, 2);
  // กันข้อความยาวมุดใต้ pill — ตัดที่ระยะจริงที่เหลือ ไม่ใช่เดาความยาวคำ
  int resetMaxW = rowW - lv_obj_get_x(reset) - 96;
  if (resetMaxW > 40) setThaiTextFit(reset, buf, &thai18, resetMaxW);

  // ป้ายชื่อรอบ — สีคือสิ่งที่บอกว่ากำลังอ่านแถวไหน ก่อนจะทันอ่านตัวอักษร
  lv_obj_t* pill = lv_obj_create(row);
  lv_obj_set_size(pill, 84, 26);
  lv_obj_align(pill, LV_ALIGN_TOP_RIGHT, 0, 2);
  lv_obj_set_style_bg_color(pill, lv_color_hex(pillCol), 0);
  lv_obj_set_style_border_width(pill, 0, 0);
  lv_obj_set_style_radius(pill, 13, 0);
  lv_obj_set_style_pad_all(pill, 0, 0);
  lv_obj_remove_flag(pill, LV_OBJ_FLAG_SCROLLABLE);
  lv_obj_add_flag(pill, LV_OBJ_FLAG_EVENT_BUBBLE);
  lv_obj_t* pillText = lv_label_create(pill);
  lv_obj_set_style_text_font(pillText, &thai18, 0);
  lv_obj_set_style_text_color(pillText, lv_color_hex(0x0E1424), 0);  // หมึกเข้มบนพื้นสว่าง
  setThaiText(pillText, label);
  lv_obj_center(pillText);

  // รางต้องสว่างกว่าพื้นพอให้เห็นความยาวเต็มตอนใช้ไปน้อย
  lv_obj_t* track = lv_obj_create(row);
  lv_obj_set_size(track, rowW, 10);
  lv_obj_align(track, LV_ALIGN_BOTTOM_LEFT, 0, -6);
  lv_obj_set_style_bg_color(track, lv_color_hex(0x2B3556), 0);
  lv_obj_set_style_border_width(track, 0, 0);
  lv_obj_set_style_radius(track, LV_RADIUS_CIRCLE, 0);
  lv_obj_set_style_pad_all(track, 0, 0);
  lv_obj_remove_flag(track, LV_OBJ_FLAG_SCROLLABLE);
  lv_obj_add_flag(track, LV_OBJ_FLAG_EVENT_BUBBLE);

  int w = known ? (int)(rowW * constrain(pct, 0.0f, 100.0f) / 100.0f + 0.5f) : 0;
  if (w > 0) {
    lv_obj_t* fill = lv_obj_create(track);
    lv_obj_set_size(fill, w, 10);
    lv_obj_set_pos(fill, 0, 0);
    lv_obj_set_style_bg_color(fill, lv_color_hex(col), 0);
    lv_obj_set_style_border_width(fill, 0, 0);
    lv_obj_set_style_radius(fill, LV_RADIUS_CIRCLE, 0);
    lv_obj_set_style_pad_all(fill, 0, 0);
    lv_obj_remove_flag(fill, LV_OBJ_FLAG_SCROLLABLE);
    lv_obj_add_flag(fill, LV_OBJ_FLAG_EVENT_BUBBLE);
  }

  // ขีดบอกว่า "ควรใช้ถึงไหนแล้ว" — คำนวณจากเวลาที่เหลือล้วน ๆ ไม่ต้องส่งอะไรเพิ่มมาจากหลังบ้าน
  if (minutesLeft > 0 && windowMin > 0) {
    int elapsed = constrain(windowMin - minutesLeft, 0, windowMin);
    lv_obj_t* pace = lv_obj_create(row);
    lv_obj_set_size(pace, 2, 16);
    // คร่อมรางพอดี ยื่นพ้นหัวท้ายข้างละ 3 — ยาวกว่านี้อ่านเป็นเส้นแบ่ง ไม่ใช่หมุดบอกจังหวะ
    lv_obj_align(pace, LV_ALIGN_BOTTOM_LEFT, (int)((int64_t)rowW * elapsed / windowMin), -3);
    lv_obj_set_style_bg_color(pace, lv_color_hex(C_TEXT), 0);
    lv_obj_set_style_border_width(pace, 0, 0);
    lv_obj_set_style_radius(pace, 0, 0);
    lv_obj_set_style_pad_all(pace, 0, 0);
    lv_obj_remove_flag(pace, LV_OBJ_FLAG_SCROLLABLE);
    lv_obj_add_flag(pace, LV_OBJ_FLAG_EVENT_BUBBLE);
  }
}

// โควตาจริงจาก Anthropic — สองรอบ อ่านเทียบกันได้ในบรรทัดเดียวกัน
static void drawQuota(lv_obj_t* parent, const CardViz& viz) {
  drawQuotaRow(parent, viz.quotaPct, viz.quotaMinutes, 5 * 60, "รอบนี้", 0xE8A87C);
  if (viz.quotaWeekPct >= 0)
    drawQuotaRow(parent, viz.quotaWeekPct, viz.quotaWeekMinutes, 7 * 24 * 60, "7 วัน", 0x7FCF8E);
}

// แท่งนอนพร้อมป้ายชื่อ+ค่า — ใช้กับ token usage ที่ค่าต่างกันหลักพันเท่า
static void drawBars(lv_obj_t* parent, const CardViz& viz) {
  float maxV = 1;
  for (int i = 0; i < viz.n; i++) maxV = max(maxV, viz.v[i]);

  for (int i = 0; i < viz.n; i++) {
    lv_obj_t* row = lv_obj_create(parent);
    lv_obj_set_size(row, lv_pct(100), 30);
    lv_obj_set_style_bg_opa(row, LV_OPA_TRANSP, 0);
    lv_obj_set_style_border_width(row, 0, 0);
    lv_obj_set_style_pad_all(row, 0, 0);
    lv_obj_clear_flag(row, LV_OBJ_FLAG_SCROLLABLE);

    lv_obj_t* name = lv_label_create(row);
    lv_obj_set_style_text_font(name, &thai18, 0);
    lv_obj_set_style_text_color(name, lv_color_hex(0x8B95B5), 0);
    lv_label_set_text(name, viz.lbl[i]);
    lv_obj_align(name, LV_ALIGN_LEFT_MID, 0, 0);

    lv_obj_t* bar = lv_bar_create(row);
    lv_obj_set_size(bar, 150, 14);
    lv_obj_align(bar, LV_ALIGN_LEFT_MID, 100, 0);
    lv_obj_set_style_bg_color(bar, lv_color_hex(0x232C4A), LV_PART_MAIN);
    lv_obj_set_style_bg_color(bar, lv_color_hex(0x4ADE80), LV_PART_INDICATOR);
    lv_obj_set_style_radius(bar, 7, LV_PART_INDICATOR);
    lv_bar_set_range(bar, 0, 1000);
    lv_bar_set_value(bar, (int32_t)(viz.v[i] / maxV * 1000), LV_ANIM_OFF);

    lv_obj_t* val = lv_label_create(row);
    lv_obj_set_style_text_font(val, &thai18, 0);
    lv_obj_set_style_text_color(val, lv_color_hex(0xF5F7FF), 0);
    char buf[16];
    float x = viz.v[i];
    if (x >= 1e6f) snprintf(buf, sizeof(buf), "%.1fM", x / 1e6f);
    else if (x >= 1e3f) snprintf(buf, sizeof(buf), "%.0fk", x / 1e3f);
    else snprintf(buf, sizeof(buf), "%.0f", x);
    lv_label_set_text(val, buf);
    lv_obj_align(val, LV_ALIGN_RIGHT_MID, 0, 0);
  }
}

// สไตล์กราฟกลาง — เส้นตารางต้องจางกว่าเส้นข้อมูลเสมอ ไม่งั้นแย่งสายตา
static lv_obj_t* makeChart(lv_obj_t* parent, int h) {
  lv_obj_t* chart = lv_chart_create(parent);
  lv_obj_set_size(chart, 380, h);
  lv_chart_set_type(chart, LV_CHART_TYPE_LINE);
  lv_obj_set_style_bg_color(chart, lv_color_hex(C_BG), 0);
  lv_obj_set_style_border_width(chart, 0, 0);
  lv_obj_set_style_radius(chart, 10, 0);
  lv_obj_set_style_pad_all(chart, 8, 0);
  lv_obj_set_style_line_color(chart, lv_color_hex(C_GRID), LV_PART_MAIN);
  lv_obj_set_style_line_width(chart, 1, LV_PART_MAIN);
  lv_obj_set_style_size(chart, 0, 0, LV_PART_INDICATOR);
  lv_obj_set_style_line_width(chart, 3, LV_PART_ITEMS);
  lv_obj_set_style_line_rounded(chart, true, LV_PART_ITEMS);
  lv_chart_set_div_line_count(chart, 4, 0);
  return chart;
}

// WMO code → ไอคอน Google (ชุด dark เพราะ UI พื้นเข้ม) — ตารางย่อเท่าที่ไทยเจอจริง
static const lv_image_dsc_t* weatherIcon(uint16_t code) {
  switch (code) {
    case 0:  case 1:  return &wi_sunny;
    case 2:            return &wi_partly_cloudy;
    case 3:            return &wi_mostly_cloudy;
    case 45: case 48:  return &wi_mist;
    case 51: case 53:  return &wi_drizzle;
    case 55: case 61:  return &wi_showers;
    case 63:           return &wi_showers;
    case 65: case 82:  return &wi_heavy;
    case 80: case 81:  return &wi_scattered_showers;
    case 95: case 96:  return &wi_isolated_tstorms;
    case 99:           return &wi_strong_tstorms;
    default:           return &wi_cloudy;
  }
}

static void drawWeatherIcon(lv_obj_t* parent, uint16_t code) {
  lv_obj_t* img = lv_image_create(parent);
  lv_image_set_src(img, weatherIcon(code));
  lv_obj_add_flag(img, LV_OBJ_FLAG_EVENT_BUBBLE);
}

// header อากาศ: ไอคอน + อุณหภูมิใหญ่ + ตัวเลขย่อยซ้าย / วัน-เวลา-สภาพอากาศชิดขวา
static void drawWeatherHeader(lv_obj_t* parent) {
  lv_obj_t* head = plainBox(parent, kGraphW, 60);

  lv_obj_t* icon = lv_image_create(head);
  lv_image_set_src(icon, weatherIcon(gWeather.nowCode));
  lv_image_set_scale(icon, 366);  // 256 = ขนาดจริง 28px → 366 ได้ ~40px
  lv_obj_add_flag(icon, LV_OBJ_FLAG_EVENT_BUBBLE);
  lv_obj_align(icon, LV_ALIGN_LEFT_MID, 6, 0);

  lv_obj_t* temp = lv_label_create(head);
  lv_obj_set_style_text_font(temp, &thai36, 0);
  lv_obj_set_style_text_color(temp, lv_color_hex(C_TEXT), 0);
  lv_label_set_text_fmt(temp, "%d°", gWeather.nowTemp);
  lv_obj_align(temp, LV_ALIGN_LEFT_MID, 48, 0);

  lv_obj_t* stats = lv_label_create(head);
  lv_obj_set_style_text_font(stats, &thai14, 0);
  lv_obj_set_style_text_color(stats, lv_color_hex(C_MUTED), 0);
  lv_obj_set_style_text_line_space(stats, 2, 0);
  char buf[96];
  snprintf(buf, sizeof(buf), "โอกาสฝนตก: %d%%\nความชื้น: %d%%\nลม: %d กม./ชม.",
           gWeather.nowRain, gWeather.nowHum, gWeather.nowWind);
  setThaiText(stats, buf);
  lv_obj_align(stats, LV_ALIGN_LEFT_MID, 120, 0);

  // ขวา: ชื่อหัวข้อ + วันเวลาเครื่อง (NTP) + คำบรรยายสภาพอากาศ
  lv_obj_t* right = lv_label_create(head);
  lv_obj_set_style_text_font(right, &thai14, 0);
  lv_obj_set_style_text_color(right, lv_color_hex(C_MUTED), 0);
  lv_obj_set_style_text_align(right, LV_TEXT_ALIGN_RIGHT, 0);
  lv_obj_set_style_text_line_space(right, 2, 0);
  time_t nowSec = time(nullptr);
  struct tm tmNow;
  localtime_r(&nowSec, &tmNow);
  snprintf(buf, sizeof(buf), "สภาพอากาศ\nวัน%s %02d:%02d\n%s",
           kThaiDays[tmNow.tm_wday], tmNow.tm_hour, tmNow.tm_min, gWeather.nowCond);
  setThaiText(right, buf);
  lv_obj_align(right, LV_ALIGN_RIGHT_MID, -2, 0);
}

// กราฟโอกาสฝน 24 ชม.ข้างหน้า (ทุก 3 ชม.) — แท่งขั้นบันไดสเกลตายตัว 0-100%
// สเกลตายตัวเพราะ % ต้องเทียบกันได้ข้ามวัน ถ้า auto-scale วันฝน 5% จะดูสูงเท่าวันฝน 90%
static void drawRainHours(lv_obj_t* parent) {
  int n = gWeather.hourN;
  if (n < 2) return;

  lv_obj_t* wrap = plainBox(parent, kGraphW, kGraphTop + kGraphH + 20);
  const int slot = kGraphW / n;
  for (int i = 0; i < n; i++) {
    bool nowSlot = (i == 0);  // backend ไล่จากชั่วโมงปัจจุบัน แท่งแรกจึงคือช่วงที่ยืนอยู่
    int x = i * slot;
    int h = kGraphH * gWeather.hourRain[i] / 100;
    if (h < 3) h = 3;  // 0% ก็ยังต้องเห็นเส้นฐาน ไม่งั้นดูเหมือนข้อมูลหาย

    // ช่วงปัจจุบันมีแถบพื้นเต็มความสูง — ระบุตำแหน่งได้แม้ฝน 0% แท่งเตี้ยติดพื้น
    if (nowSlot) {
      lv_obj_t* band = plainBox(wrap, slot, kGraphH + 20);
      lv_obj_set_style_bg_opa(band, LV_OPA_COVER, 0);
      lv_obj_set_style_bg_color(band, lv_color_hex(C_GRID), 0);
      lv_obj_set_style_radius(band, 8, 0);
      lv_obj_set_pos(band, x, kGraphTop);
    }

    lv_obj_t* bar = plainBox(wrap, slot - 4, h);
    lv_obj_set_style_bg_opa(bar, LV_OPA_COVER, 0);
    lv_obj_set_style_bg_color(bar, lv_color_hex(nowSlot ? 0x2F4372 : 0x1C2949), 0);
    lv_obj_set_pos(bar, x + 2, kGraphTop + kGraphH - h);

    lv_obj_t* cap = plainBox(wrap, slot - 4, 3);  // ขอบบนสีน้ำ = เส้นข้อมูลจริง
    lv_obj_set_style_bg_opa(cap, LV_OPA_COVER, 0);
    lv_obj_set_style_bg_color(cap, lv_color_hex(nowSlot ? C_WARN : 0x60A5FA), 0);
    lv_obj_set_pos(cap, x + 2, kGraphTop + kGraphH - h);

    lv_obj_t* pct = lv_label_create(wrap);
    lv_obj_set_style_text_font(pct, &thai14, 0);
    lv_obj_set_style_text_color(pct, lv_color_hex(nowSlot ? C_WARN : 0x60A5FA), 0);
    lv_obj_set_style_text_align(pct, LV_TEXT_ALIGN_CENTER, 0);
    lv_obj_set_width(pct, slot);
    lv_label_set_text_fmt(pct, "%d%%", gWeather.hourRain[i]);
    lv_obj_set_pos(pct, x, 0);

    lv_obj_t* hr = lv_label_create(wrap);
    lv_obj_set_style_text_font(hr, &thai14, 0);
    lv_obj_set_style_text_color(hr, lv_color_hex(nowSlot ? C_WARN : C_MUTED), 0);
    lv_obj_set_style_text_align(hr, LV_TEXT_ALIGN_CENTER, 0);
    lv_obj_set_width(hr, slot);
    if (nowSlot) setThaiText(hr, "ตอนนี้");
    else lv_label_set_text(hr, gWeather.hourLbl[i]);
    lv_obj_set_pos(hr, x, kGraphTop + kGraphH + 2);
  }
}

// พลังงานรายยาม — เส้นต่อจุด 3 ระดับ แบบเดียวกับหน้าปฏิทินของแอป saju
static uint32_t sajuColor(int lv) {
  return lv >= 2 ? C_UP : lv == 1 ? C_WARN : C_DOWN;
}

static const int kSjAxis = 40;                 // ที่ของป้ายระดับฝั่งซ้าย
static const int kSjTop = 16, kSjPlot = 74;    // แถบคำอธิบายด้านบน + ความสูงพื้นที่กราฟ
static int sjX[12], sjY[12], sjN = 0;

// เส้นต่อจุดต้องวาดเอง — lv_chart ผูกกับสเกลตัวเลข แต่นี่เป็นระดับ 3 ขั้นที่ไม่ใช่ปริมาณ
static void drawSajuLine(lv_event_t* e) {
  lv_obj_t* obj = (lv_obj_t*)lv_event_get_target(e);
  lv_layer_t* layer = lv_event_get_layer(e);
  lv_area_t a;
  lv_obj_get_coords(obj, &a);

  lv_draw_line_dsc_t line;
  lv_draw_line_dsc_init(&line);
  line.color = lv_color_hex(0x6B7BA8);
  line.width = 2;
  line.opa = LV_OPA_COVER;
  line.round_start = line.round_end = 1;
  for (int i = 0; i + 1 < sjN; i++) {
    line.p1.x = a.x1 + sjX[i];     line.p1.y = a.y1 + sjY[i];
    line.p2.x = a.x1 + sjX[i + 1]; line.p2.y = a.y1 + sjY[i + 1];
    lv_draw_line(layer, &line);
  }
}

static void drawSaju(lv_obj_t* parent) {
  int n = min((int)gSaju.n, 12);
  if (n < 2) return;
  sjN = n;

  lv_obj_t* wrap = plainBox(parent, kGraphW, kSjTop + kSjPlot + 20);

  // คำอธิบายสีอยู่บนสุด อ่านก่อนแล้วค่อยลงมาดูกราฟ
  static const struct { const char* t; int lv; } keys[] = {{"ดี", 2}, {"ท้าทาย", 1}, {"ระวัง", 0}};
  int kx = kGraphW;
  for (int i = 2; i >= 0; i--) {
    lv_obj_t* t = lv_label_create(wrap);
    lv_obj_set_style_text_font(t, &thai14, 0);
    lv_obj_set_style_text_color(t, lv_color_hex(C_MUTED), 0);
    setThaiText(t, keys[i].t);
    lv_obj_update_layout(t);
    kx -= lv_obj_get_width(t);
    lv_obj_set_pos(t, kx, 0);
    kx -= 10;

    lv_obj_t* d = plainBox(wrap, 6, 6);
    lv_obj_set_style_bg_opa(d, LV_OPA_COVER, 0);
    lv_obj_set_style_bg_color(d, lv_color_hex(sajuColor(keys[i].lv)), 0);
    lv_obj_set_style_radius(d, 3, 0);
    lv_obj_set_pos(d, kx, 6);
    kx -= 14;
  }

  // เส้นระดับ + ป้ายซ้าย
  const int rowY[3] = {kSjTop + 6, kSjTop + kSjPlot / 2, kSjTop + kSjPlot - 8};
  for (int r = 0; r < 3; r++) {
    lv_obj_t* g = plainBox(wrap, kGraphW - kSjAxis, 1);
    lv_obj_set_style_bg_opa(g, 60, 0);
    lv_obj_set_style_bg_color(g, lv_color_hex(C_GRID), 0);
    lv_obj_set_pos(g, kSjAxis, rowY[r]);

    lv_obj_t* t = lv_label_create(wrap);
    lv_obj_set_style_text_font(t, &thai14, 0);
    lv_obj_set_style_text_color(t, lv_color_hex(C_MUTED), 0);
    lv_obj_set_style_text_align(t, LV_TEXT_ALIGN_RIGHT, 0);
    lv_obj_set_width(t, kSjAxis - 6);
    setThaiText(t, keys[r].t);
    lv_obj_set_pos(t, 0, rowY[r] - 9);
  }

  const int slot = (kGraphW - kSjAxis) / n;
  for (int i = 0; i < n; i++) {
    sjX[i] = kSjAxis + slot * i + slot / 2;
    sjY[i] = rowY[2 - gSaju.lv[i]];
  }

  lv_obj_t* plot = plainBox(wrap, kGraphW, kSjTop + kSjPlot);
  lv_obj_set_pos(plot, 0, 0);
  lv_obj_add_event_cb(plot, drawSajuLine, LV_EVENT_DRAW_MAIN_END, nullptr);

  for (int i = 0; i < n; i++) {
    bool nowSlot = (gSaju.hr[i] == gSaju.nowH);
    uint32_t col = sajuColor(gSaju.lv[i]);

    // ยามปัจจุบันเป็นวงแหวน ไม่ใช่จุดใหญ่ — ตายังหาเจอแม้สีเดียวกับเพื่อนบ้าน
    if (nowSlot) {
      lv_obj_t* ring = plainBox(wrap, 18, 18);
      lv_obj_set_style_radius(ring, 9, 0);
      lv_obj_set_style_border_width(ring, 2, 0);
      lv_obj_set_style_border_color(ring, lv_color_hex(col), 0);
      lv_obj_set_style_bg_opa(ring, LV_OPA_COVER, 0);
      lv_obj_set_style_bg_color(ring, lv_color_hex(C_CARD), 0);
      lv_obj_set_pos(ring, sjX[i] - 9, sjY[i] - 9);
    }
    lv_obj_t* dot = plainBox(wrap, nowSlot ? 8 : 9, nowSlot ? 8 : 9);
    lv_obj_set_style_bg_opa(dot, LV_OPA_COVER, 0);
    lv_obj_set_style_bg_color(dot, lv_color_hex(col), 0);
    lv_obj_set_style_radius(dot, 5, 0);
    lv_obj_set_pos(dot, sjX[i] - (nowSlot ? 4 : 5), sjY[i] - (nowSlot ? 4 : 5));

    lv_obj_t* hr = lv_label_create(wrap);
    lv_obj_set_style_text_font(hr, &thai14, 0);
    lv_obj_set_style_text_color(hr, lv_color_hex(nowSlot ? C_TEXT : C_MUTED), 0);
    lv_obj_set_style_text_align(hr, LV_TEXT_ALIGN_CENTER, 0);
    lv_obj_set_width(hr, slot);
    lv_label_set_text_fmt(hr, "%02d", gSaju.hr[i]);
    lv_obj_set_pos(hr, sjX[i] - slot / 2, kSjTop + kSjPlot + 2);
  }
}

// แถวพยากรณ์รายวัน — วันนี้ไฮไลต์ไว้เป็นจุดอ้างอิงสายตา
static void drawForecast(lv_obj_t* parent) {
  int n = min((int)gWeather.fcN, 8);
  if (!n) return;

  lv_obj_t* row = plainBox(parent, kGraphW, 80);
  lv_obj_set_flex_flow(row, LV_FLEX_FLOW_ROW);
  lv_obj_set_flex_align(row, LV_FLEX_ALIGN_SPACE_BETWEEN, LV_FLEX_ALIGN_CENTER, LV_FLEX_ALIGN_CENTER);

  for (int i = 0; i < n; i++) {
    lv_obj_t* tile = plainBox(row, kGraphW / 8, 78);
    lv_obj_set_style_radius(tile, 10, 0);
    if (i == 0) {
      lv_obj_set_style_bg_opa(tile, LV_OPA_COVER, 0);
      lv_obj_set_style_bg_color(tile, lv_color_hex(C_GRID), 0);
    }
    lv_obj_set_flex_flow(tile, LV_FLEX_FLOW_COLUMN);
    lv_obj_set_flex_align(tile, LV_FLEX_ALIGN_CENTER, LV_FLEX_ALIGN_CENTER, LV_FLEX_ALIGN_CENTER);
    lv_obj_set_style_pad_row(tile, 0, 0);

    lv_obj_t* day = lv_label_create(tile);
    lv_obj_set_style_text_font(day, &thai14, 0);
    lv_obj_set_style_text_color(day, lv_color_hex(C_TEXT), 0);
    setThaiText(day, gWeather.fcDay[i]);

    drawWeatherIcon(tile, gWeather.fcCode[i]);

    lv_obj_t* hi = lv_label_create(tile);
    lv_obj_set_style_text_font(hi, &thai14, 0);
    lv_obj_set_style_text_color(hi, lv_color_hex(C_TEXT), 0);
    lv_label_set_text_fmt(hi, "%d°", gWeather.fcHi[i]);

    lv_obj_t* lo = lv_label_create(tile);
    lv_obj_set_style_text_font(lo, &thai14, 0);
    lv_obj_set_style_text_color(lo, lv_color_hex(C_MUTED), 0);
    lv_label_set_text_fmt(lo, "%d°", gWeather.fcLo[i]);
  }
}

// เกจครึ่งวงกลมสำหรับคะแนน 0-100
// ราคาหุ้น: โลโก้ + ticker + %เปลี่ยนแปลง แล้วกราฟเส้น 1 เดือน
static void drawPrice(lv_obj_t* parent, const CardViz& viz) {
  bool up = viz.changePct >= 0;
  uint32_t col = up ? 0x4ADE80 : 0xF87171;

  lv_obj_t* head = lv_obj_create(parent);
  lv_obj_set_size(head, lv_pct(100), 32);
  lv_obj_set_style_bg_opa(head, LV_OPA_TRANSP, 0);
  lv_obj_set_style_border_width(head, 0, 0);
  lv_obj_set_style_pad_all(head, 0, 0);
  lv_obj_clear_flag(head, LV_OBJ_FLAG_SCROLLABLE);

  int textX = 0;
  if (viz.logoIdx >= -2 && viz.logoIdx != -1) {
    lv_obj_t* img = lv_image_create(head);
    lv_image_set_src(img, viz.logoIdx == -2 ? &stockLogoDsc : &logoDsc[viz.logoIdx]);
    lv_obj_align(img, LV_ALIGN_LEFT_MID, 0, 0);
    textX = kLogoPx + 10;
  }

  lv_obj_t* name = lv_label_create(head);
  lv_obj_set_style_text_font(name, &thai22, 0);
  lv_obj_set_style_text_color(name, lv_color_hex(C_TEXT), 0);
  lv_label_set_text(name, viz.ticker);
  lv_obj_align(name, LV_ALIGN_LEFT_MID, textX, 0);

  lv_obj_t* chg = lv_label_create(head);
  lv_obj_set_style_text_font(chg, &thai22, 0);
  lv_obj_set_style_text_color(chg, lv_color_hex(col), 0);
  char buf[24];
  snprintf(buf, sizeof(buf), "$%.2f  %+.1f%%", viz.v[viz.n - 1], viz.changePct);
  lv_label_set_text(chg, buf);
  lv_obj_align(chg, LV_ALIGN_RIGHT_MID, 0, 0);

  lv_obj_t* chart = makeChart(parent, 106);
  lv_chart_set_point_count(chart, viz.n);

  float lo = viz.v[0], hi = viz.v[0];
  for (int i = 0; i < viz.n; i++) { lo = min(lo, viz.v[i]); hi = max(hi, viz.v[i]); }
  // คูณ 100 เพราะ lv_chart รับ int — ราคาหุ้นมีทศนิยม 2 ตำแหน่ง
  lv_chart_set_range(chart, LV_CHART_AXIS_PRIMARY_Y, (int32_t)(lo * 100), (int32_t)(hi * 100));
  lv_chart_series_t* ser = lv_chart_add_series(chart, lv_color_hex(col), LV_CHART_AXIS_PRIMARY_Y);
  for (int i = 0; i < viz.n; i++) lv_chart_set_next_value(chart, ser, (int32_t)(viz.v[i] * 100));

  lv_obj_t* range = lv_label_create(parent);
  lv_obj_set_style_text_font(range, &thai18, 0);
  lv_obj_set_style_text_color(range, lv_color_hex(C_MUTED), 0);
  lv_label_set_text_fmt(range, "1 เดือน · ต่ำสุด $%d  ·  สูงสุด $%d", (int)lo, (int)hi);
}

static void drawScore(lv_obj_t* parent, const CardViz& viz) {
  int score = (int)viz.v[0];
  lv_obj_t* arc = lv_arc_create(parent);
  lv_obj_set_size(arc, 150, 150);
  lv_arc_set_rotation(arc, 135);
  lv_arc_set_bg_angles(arc, 0, 270);
  lv_arc_set_range(arc, 0, 100);
  lv_arc_set_value(arc, score);
  lv_obj_remove_style(arc, nullptr, LV_PART_KNOB);
  lv_obj_clear_flag(arc, LV_OBJ_FLAG_CLICKABLE);
  uint32_t col = score >= 66 ? 0x4ADE80 : score >= 40 ? 0xFBBF24 : 0xF87171;
  lv_obj_set_style_arc_color(arc, lv_color_hex(0x232C4A), LV_PART_MAIN);
  lv_obj_set_style_arc_color(arc, lv_color_hex(col), LV_PART_INDICATOR);
  lv_obj_set_style_arc_width(arc, 14, LV_PART_MAIN);
  lv_obj_set_style_arc_width(arc, 14, LV_PART_INDICATOR);

  lv_obj_t* num = lv_label_create(arc);
  lv_obj_set_style_text_font(num, &thai36, 0);
  lv_obj_set_style_text_color(num, lv_color_hex(col), 0);
  lv_label_set_text_fmt(num, "%d", score);
  lv_obj_center(num);
}

// ---------------------------------------------------------------- มาสคอต Claude
// รูปมาสคอตมาจาก tamaclaude (MIT) — ดู src/tamaclaude/README.md
// ที่นี่มีแค่ตัววาด: rect list ในพิกัด unit → lv_draw_rect ใน LV_EVENT_DRAW_MAIN
// ponytail: วาดใน draw event ไม่ต้องจอง canvas buffer เลยสักไบต์

// px ต่อ unit — กรอบวาดมาตรฐานคือ 23.9 x 17.6 unit (กว้างกว่าตัว เพราะเผื่อที่ให้ prop)
static const float kMascotCardPx = 2.6f;   // 62 x 46 px บนการ์ด
static const float kMascotBigPx = 8.0f;    // 191 x 141 px ในหน้า detail

static lv_timer_t* mascotTimer = nullptr;
static float mascotPhase = 0;   // 0..1 ต่อหนึ่งลูปอนิเมชัน (~1 วินาที)
static int mascotCycle = 0;

// ทะเบียนมาสคอตที่อยู่บนจอ — ตัวจับเวลาตัวเดียวสั่งวาดใหม่ให้ทุกตัว
// ถอนตัวเองออกตอนถูกลบ (การ์ดถูกสร้างใหม่ทุกรอบ refresh) ไม่งั้นจะเหลือ pointer ค้าง
static lv_obj_t* gMascots[4];
static int gMascotN = 0;

// เครื่องมือที่ Claude ใช้อยู่ → ท่าของมาสคอต (prop บอกว่าทำอะไร)
static ct_state_t claudeVisualState() {
  switch (gClaude.state) {
    case CL_WAITING: return CT_STATE_WAITING;    // นาฬิกาลอยเหนือหัว
    case CL_IDLE:    return CT_STATE_SLEEPING;   // zZ
    case CL_NONE:    return CT_STATE_SLEEPING;
    default: break;
  }
  const char* t = gClaude.tool;
  if (!t[0]) return CT_STATE_THINKING;                                  // จุดไข่ปลา
  if (!strcmp(t, "Bash") || !strcmp(t, "BashOutput")) return CT_STATE_BUILDING;  // ค้อน
  if (!strcmp(t, "Read") || !strcmp(t, "Grep") || !strcmp(t, "Glob")) return CT_STATE_READING;
  if (!strcmp(t, "WebSearch") || !strcmp(t, "WebFetch")) return CT_STATE_SEARCHING;  // ลูกโลก
  if (!strcmp(t, "Task") || !strcmp(t, "Agent")) return CT_STATE_CONDUCTING;  // วาทยกร
  return CT_STATE_WRITING;  // Edit/Write/อื่น ๆ — นั่งพิมพ์แล็ปท็อป
}

// ต้นฉบับวาดแบบนี้เป๊ะ (ct_ui.c: draw_mascot_rects) — clamp รัศมีเองไม่ปล่อยให้ LVGL
static void drawMascotRects(lv_layer_t* layer, const ct_rects_t* rects, float ox, float oy, float px) {
  lv_draw_rect_dsc_t dsc;
  lv_draw_rect_dsc_init(&dsc);
  dsc.bg_opa = LV_OPA_COVER;
  dsc.border_width = 0;

  for (int i = 0; i < rects->count; i++) {
    const ct_rect_t* r = &rects->items[i];
    int x0 = (int)lroundf(ox + r->x * px);
    int y0 = (int)lroundf(oy + r->y * px);
    int x1 = (int)lroundf(ox + (r->x + r->w) * px);
    int y1 = (int)lroundf(oy + (r->y + r->h) * px);
    if (x1 <= x0 || y1 <= y0) continue;  // ชิ้นที่บางกว่าหนึ่งพิกเซลหายไปเลย
    int radius = (int)lroundf(r->r * px);
    int half = ((x1 - x0) < (y1 - y0) ? (x1 - x0) : (y1 - y0)) / 2;
    dsc.radius = radius < half ? radius : half;
    dsc.bg_color = lv_color_hex(((r->color & 0xF800) << 8) | ((r->color & 0x07E0) << 5) |
                                ((r->color & 0x001F) << 3));  // RGB565 → 888
    lv_area_t a = {.x1 = x0, .y1 = y0, .x2 = x1 - 1, .y2 = y1 - 1};
    lv_draw_rect(layer, &dsc, &a);
  }
}

// user_data เก็บ px แบบ float ที่ยัดลง pointer — เลี่ยง malloc ต่อมาสคอตหนึ่งตัว
union MascotUD { void* p; float px; };

static void mascotDraw(lv_event_t* e) {
  lv_obj_t* obj = (lv_obj_t*)lv_event_get_target_obj(e);
  lv_layer_t* layer = lv_event_get_layer(e);
  MascotUD ud;
  ud.p = lv_obj_get_user_data(obj);
  const float px = ud.px;

  lv_area_t coords;
  lv_obj_get_coords(obj, &coords);

  // ponytail: static — ct_rects_t หนัก 1.7KB ใหญ่เกินจะวางบน stack ของ draw callback
  static ct_rects_t rects;  // draw callback รันบน task เดียว ไม่ reentrant
  ct_mascot_build_centered(&rects, claudeVisualState(), mascotPhase, true, mascotCycle);
  // ต้นฉบับวาง "ฝ่าเท้า" ไว้ที่ y = 12 unit — จับก้นกรอบวาดให้ตรงฝ่าเท้าเสมอ
  drawMascotRects(layer, &rects, coords.x1 - CT_BOX_X0 * px,
                  coords.y2 + 1 - CT_BOX_Y1 * px, px);
}

// โควตาเหลือน้อย = มาสคอตขยับช้าลง (ท่าเดียวกับ tamaclaude `7038a43` ที่ลดความเร็วเดิน
// 34/25/17 px/s) ใช้ขั้นเดียวกับสีแถบโควตาเป๊ะ ไม่ตั้งเกณฑ์ชุดที่สองให้เลื่อนจากกันทีหลัง
// ต้นฉบับสลับระดับได้เฉพาะตอนขึ้นเที่ยวใหม่เพราะความเร็วที่เปลี่ยนกลางทางทำให้ตัวที่เดินอยู่
// กระโดด — ของเราไม่ต้อง เพราะ phase เดินสะสมทีละก้าว เปลี่ยนขนาดก้าวกลางลูปก็ยังต่อเนื่อง
static constexpr float mascotPhaseStep(float pct) {
  return pct >= 85 ? 0.04f : pct >= 60 ? 0.06f : 0.08f;  // ลูปละ ~2 / 1.3 / 1 วินาที
}
static_assert(mascotPhaseStep(-1) == 0.08f, "ยังไม่รู้โควตา = จังหวะปกติ ไม่ใช่ช้าสุด");
static_assert(mascotPhaseStep(59) == 0.08f, "");
static_assert(mascotPhaseStep(60) == 0.06f, "");
static_assert(mascotPhaseStep(85) == 0.04f, "");

// เดินอนิเมชันของทุกตัวพร้อมกันจากตัวจับเวลาตัวเดียว แล้วสั่งวาดใหม่
static void mascotTick(lv_timer_t*) {
  mascotPhase += mascotPhaseStep(gQuotaWorst);
  if (mascotPhase >= 1.0f) { mascotPhase -= 1.0f; mascotCycle++; }
  for (int i = 0; i < gMascotN; i++) lv_obj_invalidate(gMascots[i]);
}

static void mascotDeleted(lv_event_t* e) {
  lv_obj_t* obj = (lv_obj_t*)lv_event_get_target_obj(e);
  for (int i = 0; i < gMascotN; i++) {
    if (gMascots[i] != obj) continue;
    gMascots[i] = gMascots[--gMascotN];
    return;
  }
}

// px = พิกเซลต่อ unit. คืน object ที่เอาไป align ต่อได้ — ฝ่าเท้าอยู่ที่ขอบล่างพอดี
static lv_obj_t* makeMascot(lv_obj_t* parent, float px) {
  const int w = (int)lroundf((CT_BOX_X1 - CT_BOX_X0) * px);
  const int h = (int)lroundf((CT_BOX_Y1 - CT_BOX_Y0) * px);
  lv_obj_t* o = plainBox(parent, w, h);
  lv_obj_remove_flag(o, LV_OBJ_FLAG_CLICKABLE);
  MascotUD ud;
  ud.px = px;
  lv_obj_set_user_data(o, ud.p);
  lv_obj_add_event_cb(o, mascotDraw, LV_EVENT_DRAW_MAIN, nullptr);
  lv_obj_add_event_cb(o, mascotDeleted, LV_EVENT_DELETE, nullptr);
  if (gMascotN < (int)(sizeof(gMascots) / sizeof(gMascots[0]))) gMascots[gMascotN++] = o;
  if (!mascotTimer) mascotTimer = lv_timer_create(mascotTick, 80, nullptr);
  return o;
}

// หน้า detail: ฉากแบบต้นฉบับ — ฟ้า เมฆ หญ้า แล้วมาสคอตยืนบนเส้นขอบฟ้า
static void drawClaude(lv_obj_t* parent) {
  // สูงพอให้กรอบมาสคอต (17.6 unit) + ระยะที่ยกพ้นหญ้า อยู่ในฉากครบ
  // เตี้ยกว่านี้ LVGL จะ clip ของที่ลอยเหนือหัว (นาฬิกา/zZ) หายไปครึ่งชิ้น
  const int stageH = (int)lroundf((CT_BOX_Y1 - CT_BOX_Y0) * kMascotBigPx) + 36;
  lv_obj_t* stage = lv_obj_create(parent);
  lv_obj_set_size(stage, kGraphW, stageH);
  lv_obj_set_style_bg_color(stage, lv_color_hex(0xBDDFF7), 0);  // CT_COL_SKY_DAY
  lv_obj_set_style_border_width(stage, 0, 0);
  lv_obj_set_style_radius(stage, 10, 0);
  lv_obj_set_style_pad_all(stage, 0, 0);
  lv_obj_remove_flag(stage, LV_OBJ_FLAG_SCROLLABLE);
  lv_obj_add_flag(stage, LV_OBJ_FLAG_EVENT_BUBBLE);

  const int horizon = stageH - 34;
  lv_obj_t* grass = lv_obj_create(stage);
  lv_obj_set_size(grass, kGraphW, stageH - horizon);
  lv_obj_align(grass, LV_ALIGN_BOTTOM_MID, 0, 0);
  lv_obj_set_style_bg_color(grass, lv_color_hex(0x6BAB5A), 0);  // CT_COL_GRASS_DAY
  lv_obj_set_style_border_width(grass, 0, 0);
  lv_obj_set_style_radius(grass, 0, 0);
  lv_obj_set_style_pad_all(grass, 0, 0);
  lv_obj_remove_flag(grass, LV_OBJ_FLAG_SCROLLABLE);
  lv_obj_add_flag(grass, LV_OBJ_FLAG_EVENT_BUBBLE);

  // เมฆ 2 ก้อน — ก้อนละสองแถบซ้อน ให้ได้ทรงป่องกลางแบบต้นฉบับ
  const int cloud[2][2] = {{40, 22}, {kGraphW - 120, 40}};
  for (auto& c : cloud) {
    for (int k = 0; k < 2; k++) {
      lv_obj_t* p = lv_obj_create(stage);
      lv_obj_set_size(p, k ? 46 : 30, 9);
      lv_obj_set_pos(p, c[0] + (k ? 0 : 8), c[1] + (k ? 8 : 0));
      lv_obj_set_style_bg_color(p, lv_color_hex(0xF7FBFF), 0);
      lv_obj_set_style_border_width(p, 0, 0);
      lv_obj_set_style_radius(p, 4, 0);
      lv_obj_set_style_pad_all(p, 0, 0);
      lv_obj_remove_flag(p, LV_OBJ_FLAG_SCROLLABLE);
      lv_obj_add_flag(p, LV_OBJ_FLAG_EVENT_BUBBLE);
    }
  }

  lv_obj_t* m = makeMascot(stage, kMascotBigPx);
  lv_obj_align(m, LV_ALIGN_BOTTOM_LEFT, 26, -(stageH - horizon) + 6);

  // ป้ายชื่อโปรเจกต์ใต้เท้า เหมือนต้นฉบับ
  lv_obj_t* tag = lv_label_create(stage);
  lv_obj_set_style_text_font(tag, &thai14, 0);
  lv_obj_set_style_text_color(tag, lv_color_hex(0x0A2A12), 0);
  setThaiText(tag, gClaude.project[0] ? gClaude.project : "ไม่มี session");
  lv_obj_align_to(tag, m, LV_ALIGN_OUT_BOTTOM_MID, 0, 2);

  const char* headline = gClaude.state == CL_BUSY      ? "กำลังทำงาน"
                         : gClaude.state == CL_WAITING ? "รอคำตอบจากเรา"
                                                       : "ไม่มีอะไรทำ";
  lv_obj_t* h = lv_label_create(stage);
  lv_obj_set_style_text_font(h, &thai22, 0);
  lv_obj_set_style_text_color(h, lv_color_hex(0x14304A), 0);
  setThaiText(h, headline);
  lv_obj_align(h, LV_ALIGN_TOP_RIGHT, -14, 16);

  if (gClaude.tool[0]) {
    lv_obj_t* p = lv_label_create(stage);
    lv_obj_set_style_text_font(p, &thai18, 0);
    lv_obj_set_style_text_color(p, lv_color_hex(0x3A5A74), 0);
    setThaiText(p, gClaude.tool);
    lv_obj_align(p, LV_ALIGN_TOP_RIGHT, -14, 44);
  }
  if (gClaude.live > 1) {
    char line[48];
    snprintf(line, sizeof(line), "อีก %d session ทำงานอยู่", gClaude.live - 1);
    lv_obj_t* n = lv_label_create(stage);
    lv_obj_set_style_text_font(n, &thai18, 0);
    lv_obj_set_style_text_color(n, lv_color_hex(0x3A5A74), 0);
    setThaiText(n, line);
    lv_obj_align(n, LV_ALIGN_TOP_RIGHT, -14, 68);
  }
}

// โครงหน้าเต็มจอ: คอลัมน์เนื้อหา (เลื่อนได้) + แถบปุ่มขวาถาวร ปิด/ขึ้น/ลง
// ปุ่มต้องอยู่คนละ container กับเนื้อหา ไม่ใช่ปุ่มลอย — ปุ่มลอยทับเนื้อหาที่กว้างเต็มจอ
static lv_obj_t* makeFullView(lv_obj_t* parent, lv_obj_t** bodyOut) {
  lv_obj_t* view = lv_obj_create(parent);
  lv_obj_set_size(view, 480, 320);
  lv_obj_center(view);
  lv_obj_set_style_bg_color(view, lv_color_hex(C_CARD), 0);
  lv_obj_set_style_border_width(view, 0, 0);
  lv_obj_set_style_radius(view, 0, 0);
  lv_obj_set_style_pad_all(view, 0, 0);
  lv_obj_set_style_pad_column(view, 0, 0);
  lv_obj_add_flag(view, LV_OBJ_FLAG_HIDDEN);
  lv_obj_add_flag(view, LV_OBJ_FLAG_CLICKABLE);
  lv_obj_set_flex_flow(view, LV_FLEX_FLOW_ROW);
  lv_obj_remove_flag(view, LV_OBJ_FLAG_SCROLLABLE);
  lv_obj_add_event_cb(view, [](lv_event_t* e) {
    lv_obj_add_flag((lv_obj_t*)lv_event_get_current_target(e), LV_OBJ_FLAG_HIDDEN);
  }, LV_EVENT_CLICKED, nullptr);

  lv_obj_t* body = lv_obj_create(view);
  lv_obj_set_size(body, kBodyW, 320);
  lv_obj_set_style_bg_opa(body, LV_OPA_TRANSP, 0);
  lv_obj_set_style_border_width(body, 0, 0);
  lv_obj_set_style_pad_all(body, 16, 0);
  lv_obj_set_style_pad_row(body, 10, 0);
  lv_obj_set_flex_flow(body, LV_FLEX_FLOW_COLUMN);
  lv_obj_set_scrollbar_mode(body, LV_SCROLLBAR_MODE_OFF);
  lv_obj_add_flag(body, LV_OBJ_FLAG_EVENT_BUBBLE);  // แตะพื้นที่ว่างก็ปิดหน้าได้
  *bodyOut = body;

  lv_obj_t* nav = lv_obj_create(view);
  lv_obj_set_size(nav, kNavW, 320);
  lv_obj_set_style_bg_color(nav, lv_color_hex(C_HERO), 0);
  lv_obj_set_style_border_width(nav, 0, 0);
  lv_obj_set_style_radius(nav, 0, 0);
  lv_obj_set_style_pad_all(nav, 8, 0);
  lv_obj_set_style_pad_row(nav, 10, 0);
  lv_obj_set_flex_flow(nav, LV_FLEX_FLOW_COLUMN);
  lv_obj_set_flex_align(nav, LV_FLEX_ALIGN_SPACE_EVENLY, LV_FLEX_ALIGN_CENTER, LV_FLEX_ALIGN_CENTER);
  lv_obj_remove_flag(nav, LV_OBJ_FLAG_SCROLLABLE);

  // ทัชแบบต้านทาน: ตอนปล่อยนิ้วพิกัดกระโดด ถ้าหลุดนอกปุ่ม LVGL ไม่นับเป็น CLICKED
  // จึงยิงตั้งแต่กดลง ไม่รอปล่อย และขยายพื้นที่รับสัมผัสเผื่อไว้
  lv_obj_t* closeBtn = lv_button_create(nav);
  lv_obj_set_size(closeBtn, 44, 44);
  lv_obj_set_ext_click_area(closeBtn, 8);
  lv_obj_set_style_bg_color(closeBtn, lv_color_hex(0x2A3556), 0);
  lv_obj_set_style_radius(closeBtn, 22, 0);
  lv_obj_add_event_cb(closeBtn, [](lv_event_t* e) {
    lv_obj_t* btn = (lv_obj_t*)lv_event_get_current_target(e);
    lv_obj_add_flag(lv_obj_get_parent(lv_obj_get_parent(btn)), LV_OBJ_FLAG_HIDDEN);
  }, LV_EVENT_PRESSED, nullptr);

  lv_obj_t* closeLbl = lv_label_create(closeBtn);
  lv_obj_set_style_text_font(closeLbl, &thai22, 0);
  lv_obj_set_style_text_color(closeLbl, lv_color_hex(C_TEXT), 0);
  lv_label_set_text(closeLbl, "X");
  lv_obj_center(closeLbl);

  // ลากนิ้วบนทัชแบบต้านทานไม่ลื่นพอจะพึ่งอย่างเดียว — ต้องมีลูกศรทุกหน้า
  const struct { const char* icon; int dy; } btns[] = {{LV_SYMBOL_UP, -90}, {LV_SYMBOL_DOWN, 90}};
  for (const auto& b : btns) {
    lv_obj_t* sb = lv_button_create(nav);
    lv_obj_set_size(sb, 44, 74);
    lv_obj_set_style_bg_color(sb, lv_color_hex(0x2A3556), 0);
    lv_obj_set_style_radius(sb, 10, 0);
    lv_obj_set_ext_click_area(sb, 8);
    lv_obj_set_user_data(sb, (void*)(intptr_t)b.dy);
    lv_obj_add_event_cb(sb, [](lv_event_t* e) {
      lv_obj_t* btn = (lv_obj_t*)lv_event_get_current_target(e);
      int dy = (int)(intptr_t)lv_obj_get_user_data(btn);
      lv_obj_t* v = lv_obj_get_parent(lv_obj_get_parent(btn));
      lv_obj_scroll_by(lv_obj_get_child(v, 0), 0, -dy, LV_ANIM_ON);  // ลูกคนแรกคือ body
    }, LV_EVENT_PRESSED, nullptr);

    lv_obj_t* icon = lv_label_create(sb);
    lv_label_set_text(icon, b.icon);
    lv_obj_set_style_text_color(icon, lv_color_hex(0xB9C4E6), 0);
    lv_obj_center(icon);
  }
  return view;
}

// ---------- โพโมโดโร + เตือนกิจวัตร ----------
// ทำงานในเครื่องล้วน: จับเวลาด้วย millis (ไม่วูบตาม NTP) เตือนกิจวัตรอิงนาฬิกาจริง
// การ์ด 2 ใบนี้ไม่ได้มาจากหลังบ้าน จึงใช้ user_data ค่าติดลบเป็นตัวแยกออกจากการ์ด backend
static const int kPomoIdx = -2, kRemindIdx = -3;

static bool pomoRun = false, pomoBreak = false;
static uint32_t pomoDeadline = 0, pomoLeftMs = (uint32_t)cfgWorkMin * 60000UL;
static int pomoDone = 0;

// ปลุกที่ยังไม่รับทราบ — กระพริบจนกดการ์ด/ปุ่ม หรือครบ 2 นาทีก็เลิกเอง
static const char* alarmMsg = nullptr;
static uint32_t alarmAt = 0;

static lv_obj_t* pomoView = nullptr;
static lv_obj_t* pomoTimeLbl = nullptr, *pomoPhaseLbl = nullptr, *pomoBtnLbl = nullptr,
                *pomoDoneLbl = nullptr;
static lv_obj_t* pomoCardVal = nullptr, *remindCardVal = nullptr;
// คำใบ้ "แตะเพื่อปิด" โชว์อยู่หรือยัง — ต้องรีเซ็ตคู่กับ remindCardVal เพราะการ์ดถูกสร้างใหม่ทุกรอบ refresh
static bool remindHintShown = false;

static uint32_t pomoLeft() {
  if (!pomoRun) return pomoLeftMs;
  uint32_t now = millis();
  return pomoDeadline > now ? pomoDeadline - now : 0;
}

static void pomoRefreshView() {
  if (!pomoView) return;
  char t[8];
  fmtMMSS(t, sizeof(t), pomoLeft());
  lv_label_set_text(pomoTimeLbl, t);
  setThaiText(pomoBtnLbl, pomoRun ? "หยุด" : "เริ่ม");
  setThaiText(pomoPhaseLbl, pomoBreak ? "ช่วงพัก" : "ช่วงทำงาน");
  char b[32];
  snprintf(b, sizeof(b), "วันนี้ครบ %d รอบ", pomoDone);
  setThaiText(pomoDoneLbl, b);
}

static void pomoStartStop(lv_event_t*) {
  alarmMsg = nullptr;
  if (pomoRun) {
    pomoLeftMs = pomoLeft();  // ค้างเวลาที่เหลือไว้ กดเริ่มต่อจากเดิมได้
    pomoRun = false;
  } else {
    pomoDeadline = millis() + pomoLeftMs;
    pomoRun = true;
  }
  pomoRefreshView();
}

static void pomoReset(lv_event_t*) {
  alarmMsg = nullptr;
  pomoRun = false;
  pomoBreak = false;
  pomoLeftMs = (uint32_t)cfgWorkMin * 60000UL;
  pomoRefreshView();
}

static void openPomoView() {
  alarmMsg = nullptr;
  if (!pomoView) {
    lv_obj_t* body;
    pomoView = makeFullView(lv_screen_active(), &body);
    lv_obj_set_flex_align(body, LV_FLEX_ALIGN_CENTER, LV_FLEX_ALIGN_CENTER, LV_FLEX_ALIGN_CENTER);

    pomoPhaseLbl = lv_label_create(body);
    lv_obj_set_style_text_font(pomoPhaseLbl, &thai22, 0);
    lv_obj_set_style_text_color(pomoPhaseLbl, lv_color_hex(C_MUTED), 0);

    pomoTimeLbl = lv_label_create(body);  // clock48 มีแค่ 0-9 : ° — MM:SS จึงใช้ได้
    lv_obj_set_style_text_font(pomoTimeLbl, &clock48, 0);
    lv_obj_set_style_text_color(pomoTimeLbl, lv_color_hex(C_TEXT), 0);

    pomoDoneLbl = lv_label_create(body);
    lv_obj_set_style_text_font(pomoDoneLbl, &thai18, 0);
    lv_obj_set_style_text_color(pomoDoneLbl, lv_color_hex(C_MUTED), 0);

    lv_obj_t* row = lv_obj_create(body);
    lv_obj_set_size(row, kGraphW, 76);
    lv_obj_set_style_bg_opa(row, LV_OPA_TRANSP, 0);
    lv_obj_set_style_border_width(row, 0, 0);
    lv_obj_set_style_pad_all(row, 0, 0);
    lv_obj_set_style_pad_column(row, 16, 0);
    lv_obj_set_flex_flow(row, LV_FLEX_FLOW_ROW);
    lv_obj_set_flex_align(row, LV_FLEX_ALIGN_CENTER, LV_FLEX_ALIGN_CENTER, LV_FLEX_ALIGN_CENTER);
    lv_obj_remove_flag(row, LV_OBJ_FLAG_SCROLLABLE);

    // ยิงตั้งแต่ PRESSED เหมือนปุ่มอื่นทั้งจอ — resistive touch ปล่อยนิ้วแล้วพิกัดกระโดด
    const struct { const char* txt; lv_event_cb_t cb; } btns[] = {
      {nullptr, pomoStartStop}, {"รีเซ็ต", pomoReset}};
    for (const auto& b : btns) {
      lv_obj_t* btn = lv_button_create(row);
      lv_obj_set_size(btn, 140, 60);
      lv_obj_set_style_bg_color(btn, lv_color_hex(0x2A3556), 0);
      lv_obj_set_style_radius(btn, 12, 0);
      lv_obj_set_ext_click_area(btn, 8);
      lv_obj_add_event_cb(btn, b.cb, LV_EVENT_PRESSED, nullptr);

      lv_obj_t* lbl = lv_label_create(btn);
      lv_obj_set_style_text_font(lbl, &thai22, 0);
      lv_obj_set_style_text_color(lbl, lv_color_hex(C_TEXT), 0);
      lv_obj_center(lbl);
      if (b.txt) setThaiText(lbl, b.txt);
      else pomoBtnLbl = lbl;
    }
  }
  pomoRefreshView();
  lv_obj_remove_flag(pomoView, LV_OBJ_FLAG_HIDDEN);
}

// เรียกทุกวินาทีจาก updateClock — nowMin < 0 = ยังไม่ได้เวลาจาก NTP (จับเวลาได้ แต่เตือนไม่ได้)
static void tickPomodoro(int nowMin) {
  if (pomoRun && pomoLeft() == 0) {
    pomoRun = false;
    if (!pomoBreak) pomoDone++;
    pomoBreak = !pomoBreak;
    // สลับช่วงให้เอง แต่ไม่นับต่อทันที — คนต้องได้เห็นว่าครบรอบก่อน
    pomoLeftMs = (uint32_t)(pomoBreak ? cfgBreakMin : cfgWorkMin) * 60000UL;
    alarmMsg = pomoBreak ? "หมดเวลาทำงาน พักได้" : "หมดเวลาพัก กลับมาทำงาน";
    alarmAt = millis();
    pomoRefreshView();
  }

  static int lastMin = -1;
  if (nowMin >= 0 && nowMin != lastMin) {
    lastMin = nowMin;
    if (const char* due = remindDueAt(nowMin)) { alarmMsg = due; alarmAt = millis(); }
  }
  if (alarmMsg && millis() - alarmAt > 120000UL) alarmMsg = nullptr;

  bool blink = alarmMsg && ((millis() / 1000) & 1);
  uint32_t alertCol = blink ? C_WARN : C_TEXT;

  char t[8];
  fmtMMSS(t, sizeof(t), pomoLeft());
  if (pomoCardVal) {
    lv_label_set_text(pomoCardVal, t);
    lv_obj_set_style_text_color(pomoCardVal, lv_color_hex(pomoRun ? C_UP : alertCol), 0);
  }
  if (remindCardVal) {
    const char* nm = nullptr;
    int nx = nowMin >= 0 ? nextRemindMin(nowMin, &nm) : -1;
    char b[48];
    if (alarmMsg) snprintf(b, sizeof(b), "%s", alarmMsg);
    else if (nx >= 0) snprintf(b, sizeof(b), "%s อีก %d:%02d", nm, (nx - nowMin) / 60, (nx - nowMin) % 60);
    else snprintf(b, sizeof(b), "วันนี้ครบแล้ว");
    setThaiText(remindCardVal, b);
    lv_obj_set_style_text_color(remindCardVal, lv_color_hex(alarmMsg ? alertCol : C_TEXT), 0);

    // ทั้งใบกระพริบ ไม่ใช่แค่สีตัวอักษร — ตัวอักษรใบเดียวใน 12 ใบมองไม่เห็นจากมุมตา
    // และบอกวิธีปิดไว้บนใบเลย ไม่ใช่ซ่อนในหน้า detail ที่ต้องกดเข้าไปถึงจะเห็น
    lv_obj_t* card = lv_obj_get_parent(remindCardVal);
    lv_obj_set_style_bg_color(card, lv_color_hex(blink ? 0x3A2A12 : C_CARD), 0);
    // คำใบ้เปลี่ยนแค่ตอนขึ้น/ลงเตือน ไม่ใช่ทุกวินาที — จัดข้อความใหม่ทุก tick เปลืองเปล่า
    lv_obj_t* hint = lv_obj_get_child(card, 2);  // ลูกที่ 2 = บรรทัดคำอธิบาย ปกติซ่อนอยู่
    if (hint && (bool)alarmMsg != remindHintShown) {
      remindHintShown = alarmMsg;
      if (alarmMsg) {
        setThaiText(hint, "แตะเพื่อปิด");
        lv_obj_set_style_text_font(hint, &thai14, 0);
        lv_obj_set_style_text_color(hint, lv_color_hex(C_WARN), 0);
        lv_obj_align(hint, LV_ALIGN_BOTTOM_LEFT, 10, -8);
        lv_obj_remove_flag(hint, LV_OBJ_FLAG_HIDDEN);
      } else {
        lv_obj_add_flag(hint, LV_OBJ_FLAG_HIDDEN);
      }
    }
  }
  if (pomoView && !lv_obj_has_flag(pomoView, LV_OBJ_FLAG_HIDDEN)) {
    lv_label_set_text(pomoTimeLbl, t);
    lv_obj_set_style_text_color(pomoTimeLbl, lv_color_hex(pomoRun ? C_TEXT : alertCol), 0);
  }
}

static lv_obj_t* monthView = nullptr;
static lv_obj_t* monthBody = nullptr;
static lv_obj_t* monthGrid = nullptr;

static const char* kThaiDayShort[] = {"อา", "จ", "อ", "พ", "พฤ", "ศ", "ส"};
static const char* kThaiMonthsFull[] = {"มกราคม", "กุมภาพันธ์", "มีนาคม", "เมษายน", "พฤษภาคม",
                                        "มิถุนายน", "กรกฎาคม", "สิงหาคม", "กันยายน", "ตุลาคม",
                                        "พฤศจิกายน", "ธันวาคม"};

// Sakamoto — 0 = อาทิตย์ ใช้ได้ทุกเดือน ไม่ต้องอิงวันนี้
static int weekdayOf(int y, int m, int d) {
  static const int t[] = {0, 3, 2, 5, 0, 3, 5, 1, 4, 6, 2, 4};
  int yy = y - (m < 3 ? 1 : 0);
  return (yy + yy / 4 - yy / 100 + yy / 400 + t[m - 1] + d) % 7;
}

static int daysInMonth(int y, int m) {
  static const int t[] = {31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31};
  if (m == 2 && ((y % 4 == 0 && y % 100 != 0) || y % 400 == 0)) return 29;
  return t[m - 1];
}

static const char* holidayOf(int day) {
  for (int i = 0; i < gCal.holidayN; i++) {
    if (gCal.holidayDay[i] == day) return gCal.holidayLbl[i];
  }
  return nullptr;
}

// lwip resolve "ชื่อ.local" ได้บ้างไม่ได้บ้าง (คืน IPv6/แคชค้าง → connect timeout 5 วิ แล้วขึ้น -1)
// ถาม mDNS ตรง ๆ เอา IPv4 มาเสียบแทนชื่อ แล้วจำไว้ ถ้า fetch พังค่อยล้างแคชถามใหม่
static String mdnsIp;

// https (Funnel) ต้องใช้ client TLS · ponytail: setInsecure ไม่เช็คใบเซิร์ต กันได้แค่ดักฟังเฉย ๆ — กลัว MITM ค่อยปักหมุด CA ของ Let's Encrypt
//
// Funnel มีหลาย IP และเสียทีละตัวได้ (22 ธ.ค.: .153 ค้างตอน TLS แต่ .217 ปกติ) — lwip คืนมาแค่ IP เดียว
// ช่อง 0 = ถาม DNS · ช่องถัดไป = IP สำรอง · ดึงพลาดค่อยเลื่อนช่อง ได้แล้วยึดช่องเดิม
// ponytail: IP สำรองฝังไว้ ถ้า Tailscale เปลี่ยนเลข ยังวนกลับมาถาม DNS เอง — เช็กเลขใหม่: dig +short <host> @1.1.1.1
static const IPAddress kFunnelIps[] = {IPAddress(103, 84, 155, 153), IPAddress(103, 84, 155, 217)};
static const uint8_t kFunnelSlots = 1 + sizeof(kFunnelIps) / sizeof(kFunnelIps[0]);
// ช่องที่ใช้ได้ล่าสุดเก็บใน NVS — บูตใหม่เริ่มที่ตัวนั้นเลย ไม่ต้องเสีย ~1 นาทีไปลองตัวพังก่อน (29 ธ.ค.: .153 ยังค้าง)
static uint8_t funnelSlot = 0;
static bool funnelSlotLoaded = false;
static uint32_t funnelBadIp = 0;  // ตัวที่เพิ่งพัง — เลื่อนช่องแล้วเจอเลขเดิมให้ข้าม
static uint32_t funnelIp = 0;

class FunnelClient : public WiFiClientSecure {
 public:
  using WiFiClientSecure::connect;
  int connect(const char* host, uint16_t port, int32_t timeout) override {
    if (!String(host).endsWith(".ts.net")) return WiFiClientSecure::connect(host, port, timeout);
    if (!funnelSlotLoaded) {
      funnelSlotLoaded = true;
      prefs.begin("tanplanet", true);
      funnelSlot = prefs.getUChar("fslot", 0) % kFunnelSlots;
      prefs.end();
    }
    IPAddress ip;
    for (uint8_t i = 0; i < kFunnelSlots; i++) {
      if (funnelSlot > 0) ip = kFunnelIps[funnelSlot - 1];
      else if (!WiFi.hostByName(host, ip)) ip = IPAddress();
      if ((uint32_t)ip != 0 && (uint32_t)ip != funnelBadIp) break;
      funnelSlot = (funnelSlot + 1) % kFunnelSlots;
    }
    if ((uint32_t)ip == 0) return 0;
    funnelIp = ip;
    _timeout = timeout;
    // ส่ง host ไปด้วย = SNI ยังเป็นชื่อเดิม Funnel ถึงรู้ว่าจะส่งต่อให้เครื่องไหน
    return WiFiClientSecure::connect(ip, port, host, _CA_cert, _cert, _private_key);
  }
};

// ใช้แทน http.GET() ทุกที่ — code ติดลบ = ต่อไม่ติด/ค้าง (ไม่ใช่หลังบ้านตอบ error) → รอบหน้าใช้ IP อื่น
static int httpGet(HTTPClient& http) {
  int code = http.GET();
  if (code < 0 && funnelIp) {
    funnelBadIp = funnelIp;
    funnelSlot = (funnelSlot + 1) % kFunnelSlots;
    Serial.printf("funnel %s พัง (%d) → ช่อง %u\n", IPAddress(funnelIp).toString().c_str(), code, funnelSlot);
    funnelIp = 0;
  } else if (code > 0 && funnelIp) {
    if (funnelBadIp) Serial.printf("funnel ใช้ %s ได้\n", IPAddress(funnelIp).toString().c_str());
    funnelBadIp = 0;
    static uint8_t savedSlot = 0xFF;
    if (funnelSlot != savedSlot) {  // เขียนเฉพาะตอนเปลี่ยน — ถนอม flash
      prefs.begin("tanplanet", false);
      prefs.putUChar("fslot", funnelSlot);
      prefs.end();
      savedSlot = funnelSlot;
    }
  }
  return code;
}

static void httpBegin(HTTPClient& http, const String& url) {
  if (!url.startsWith("https")) { http.begin(url); return; }
  static FunnelClient tls;
  tls.setInsecure();
  // ดีฟอลต์รอ handshake 120 วิ > watchdog 20 วิ → เน็ตสะดุดทีไรรีบูตกลับหน้า "กำลังดึงข้อมูล"
  tls.setHandshakeTimeout(15);  // ponytail: Wi-Fi อ่อนต้องใช้ ~10 วิ · ยังต่ำกว่า watchdog 45 (5+15+8+3=31)
  http.begin(tls, url);
}
// TLS handshake กิน stack เกิน 8KB ดีฟอลต์ของ loopTask → Stack canary panic (เจอ 20 ต.ค.)
SET_LOOP_TASK_STACK_SIZE(16 * 1024);
static const char* qsep(const String& url) { return url.indexOf('?') < 0 ? "?" : "&"; }
static String backendUrl() {
  String url = DEVICE_SUMMARY_URL;
  int hs = url.indexOf("://") + 3;
  int he = url.indexOf(':', hs);
  if (he < 0) he = url.indexOf('/', hs);
  if (he < 0) he = url.length();
  String host = url.substring(hs, he);
  if (!host.endsWith(".local")) return url;
  if (mdnsIp.isEmpty()) {
    IPAddress ip = MDNS.queryHost(host.substring(0, host.length() - 6), 3000);
    if ((uint32_t)ip == 0) { Serial.printf("mdns หา %s ไม่เจอ\n", host.c_str()); return url; }
    mdnsIp = ip.toString();
    Serial.printf("mdns %s = %s\n", host.c_str(), mdnsIp.c_str());
  }
  return url.substring(0, hs) + mdnsIp + url.substring(he);
}

// ดึงปฏิทินเดือนอื่น — device-summary ส่งมาแค่เดือนปัจจุบัน
// URL ประกอบจาก DEVICE_SUMMARY_URL ตัวเดียว จะได้ไม่ต้องมี build flag ให้ลืม sync
static bool fetchMonth(int y, int m) {
  if (WiFi.status() != WL_CONNECTED) return false;
  String url = backendUrl();
  url.replace("/api/device-summary", "/api/month");
  url += qsep(url) + String("y=") + String(y) + "&m=" + String(m);

  HTTPClient http;
  http.setTimeout(8000);
  httpBegin(http, url);
  if (httpGet(http) != HTTP_CODE_OK) { http.end(); return false; }
  String payload = http.getString();
  http.end();

  JsonDocument doc;
  if (deserializeJson(doc, payload)) return false;
  int today = gCal.today;
  gCal = CalMonth{};
  gCal.y = doc["y"] | y;
  gCal.m = doc["m"] | m;
  gCal.today = today;
  for (int d : doc["buddhaDays"].as<JsonArray>()) {
    if (d >= 1 && d <= 31) gCal.buddhaMask |= 1UL << d;
  }
  for (JsonObject h : doc["holidays"].as<JsonArray>()) {
    if (gCal.holidayN >= 6) break;
    uint8_t k = gCal.holidayN;
    gCal.holidayDay[k] = h["d"] | 0;
    strncpy(gCal.holidayLbl[k], h["label"] | "", sizeof(gCal.holidayLbl[0]) - 1);
    gCal.holidayN++;
  }
  return true;
}

// การ์ด Claude ต้องสดกว่ารอบรีเฟรชใหญ่ — ดึงเฉพาะการ์ดใบนี้ก้อนเล็ก ๆ ทุก 10 วิ
// ponytail: อัปเดตป้ายในที่ ไม่ render ใหม่ทั้งจอ — เลื่อนการ์ดค้างอยู่ตรงไหนก็ไม่กระตุก
static lv_obj_t* claudeCardVal = nullptr, *claudeCardDetail = nullptr;

static void fetchClaudeNow() {
  if (WiFi.status() != WL_CONNECTED || !claudeCardVal) return;
  String url = backendUrl();
  url.replace("/api/device-summary", "/api/claude");

  HTTPClient http;
  http.setTimeout(5000);
  httpBegin(http, url);
  if (httpGet(http) != HTTP_CODE_OK) { http.end(); return; }
  String payload = http.getString();
  http.end();

  JsonDocument doc;
  if (deserializeJson(doc, payload)) return;
  JsonObject extra = doc["extra"];
  const char* st = extra["state"] | "none";
  gClaude.state = !strcmp(st, "busy")      ? CL_BUSY
                  : !strcmp(st, "waiting") ? CL_WAITING
                  : !strcmp(st, "idle")    ? CL_IDLE
                                           : CL_NONE;
  strncpy(gClaude.tool, extra["tool"] | "", sizeof(gClaude.tool) - 1);
  strncpy(gClaude.project, extra["project"] | "", sizeof(gClaude.project) - 1);
  gClaude.live = extra["live"] | 0;
  setThaiText(claudeCardVal, doc["value"] | "-");
  if (claudeCardDetail) setThaiText(claudeCardDetail, doc["detail"] | "");
}

static void openMonthView();

// เปลี่ยนเดือนต้องทำนอก event — openMonthView ลบ monthGrid ที่ปุ่มตัวเองอยู่ข้างใน
static void monthStep(void* arg) {
  int delta = (int)(intptr_t)arg;
  int y = gCal.y, m = gCal.m + delta;
  if (m > 12) { m = 1; y++; }
  if (m < 1) { m = 12; y--; }
  if (fetchMonth(y, m)) openMonthView();
}

// ดึงกราฟหุ้นตัวอื่นตอนกดเลื่อน — device-summary ส่งกราฟมาแค่ตัวที่โชว์บนการ์ด
static bool fetchStock(const char* ticker) {
  if (WiFi.status() != WL_CONNECTED) return false;
  String url = backendUrl();
  url.replace("/api/device-summary", "/api/stock");
  url += qsep(url) + String("ticker=") + String(ticker);

  HTTPClient http;
  http.setTimeout(8000);
  httpBegin(http, url);
  if (httpGet(http) != HTTP_CODE_OK) { http.end(); return false; }
  String payload = http.getString();
  http.end();

  JsonDocument doc;
  if (deserializeJson(doc, payload)) return false;

  CardViz next{};
  next.kind = VIZ_PRICE;
  next.isMarket = true;
  strncpy(next.ticker, doc["ticker"] | ticker, sizeof(next.ticker) - 1);
  next.changePct = doc["changePct"] | 0.0f;
  for (float close : doc["closes"].as<JsonArray>()) {
    if (next.n >= 24) break;
    next.v[next.n++] = close;
  }
  if (!next.n) return false;

  const char* b64 = doc["logo"];
  if (b64) {
    size_t written = 0;
    if (mbedtls_base64_decode(stockLogoBuf, sizeof(stockLogoBuf), &written,
                              (const unsigned char*)b64, strlen(b64)) == 0 &&
        written == sizeof(stockLogoBuf)) {
      stockLogoDsc = lv_image_dsc_t{};
      stockLogoDsc.header.magic = LV_IMAGE_HEADER_MAGIC;
      stockLogoDsc.header.cf = LV_COLOR_FORMAT_RGB565;
      stockLogoDsc.header.w = kLogoPx;
      stockLogoDsc.header.h = kLogoPx;
      stockLogoDsc.header.stride = kLogoPx * 2;
      stockLogoDsc.data_size = written;
      stockLogoDsc.data = stockLogoBuf;
      next.logoIdx = -2;
    }
  }
  gStockCur = next;
  return true;
}

static void showStockViz();

// เปลี่ยนตัวต้องทำนอก event — showStockViz ล้าง vizBox ที่ปุ่มตัวเองอยู่ข้างใน
static void stockStep(void* arg) {
  int delta = (int)(intptr_t)arg;
  if (!gMarket.n) return;
  gMarket.cur = (gMarket.cur + gMarket.n + delta) % gMarket.n;
  if (fetchStock(gMarket.tickers[gMarket.cur])) showStockViz();
}

// แตะวันในปฏิทิน → เปิดหน้า detail เดิมซ้อนทับ ปิดแล้วกลับมาที่ปฏิทิน
// ---------------------------------------------------------------- ฟ้าของนัดถัดไป
// แนวคิดจาก tamaclaude (ADR-0009 + ct_sky.h): การ์ดปฏิทินนั่งอยู่ใต้ฟ้า *ของชั่วโมงนัด*
// ไม่ใช่ฟ้าตอนนี้ — เหลือบแล้วรู้ว่านัดเช้าหรือเย็นก่อนจะทันได้อ่านตัวเลข
// ขอบช่วงเวลาและสีเป็นชุดเดียวกับต้นฉบับ (แปลง RGB565 → 888 แล้ว)
enum SkyPhase : uint8_t { SKY_NIGHT, SKY_DAWN, SKY_DAY, SKY_DUSK };
static SkyPhase skyPhaseAt(int hour) {
  if (hour < 5 || hour >= 19) return SKY_NIGHT;
  if (hour < 7) return SKY_DAWN;
  if (hour < 17) return SKY_DAY;
  return SKY_DUSK;
}
static const uint32_t kSkyTop[4] = {0x080C18, 0x384878, 0x5FA8DC, 0x682C78};
static const uint32_t kSkyBot[4] = {0x1E2748, 0x9A7A90, 0xB8DCF0, 0xE0743C};
static const uint32_t kSkyDisc[4] = {0xC8CCD8, 0xF0A428, 0xFFD75E, 0xF06428};
static const uint32_t kSkyCloud[4] = {0x2A3454, 0x586C98, 0xF0F8F8, 0xC06890};
// ตัวหนังสือบนฟ้า — กลางวันฟ้าสว่างต้องใช้หมึกเข้ม ที่เหลือฟ้ามืดพอจะใช้สีอ่อนได้
static const uint32_t kSkyInk[4] = {0xF2F5FF, 0xF2F5FF, 0x0B1526, 0xF2F5FF};
static const uint32_t kSkyInkDim[4] = {0xB9C4E6, 0xC9D2EC, 0x2E4258, 0xF0D8E4};
// เมฆฝนเทากว่าเมฆแดด — ฟ้าฝนที่เมฆยังขาวจั๊วะอ่านเหมือนวาดผิด
static const uint32_t kSkyCloudWet[4] = {0x1E2740, 0x3E4E70, 0x8A97AC, 0x8A6A80};

// รหัส WMO มีหลายสิบค่า แต่ฉากบนจอแยกได้จริงแค่ 4 แบบ — ขอบเขตเดียวกับ ct_sky_bucket
enum WxKind : uint8_t { WX_CLEAR, WX_CLOUD, WX_RAIN, WX_STORM };
static WxKind wxFromCode(int code) {
  if (code >= 95) return WX_STORM;
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 86) || (code >= 71 && code <= 77)) return WX_RAIN;
  if (code >= 2) return WX_CLOUD;  // 45/48 หมอกก็นับเป็นฟ้าปิด — จอเล็กแยกหมอกกับเมฆไม่ออก
  return WX_CLEAR;
}

// ดวง + เมฆสองก้อน วาดใน draw event — ไม่ต้องจอง object ให้ LVGL ไล่ layout ทีละใบ
// พื้นไล่สีเป็น style ของกล่องเอง เลยไม่ต้องแตะ gradient dsc ตรงนี้
static void skyDraw(lv_event_t* e) {
  lv_obj_t* obj = (lv_obj_t*)lv_event_get_target_obj(e);
  lv_layer_t* layer = lv_event_get_layer(e);
  const uint32_t ud = (uint32_t)(intptr_t)lv_obj_get_user_data(obj);
  const SkyPhase p = (SkyPhase)(ud & 0xFF);
  const WxKind wx = (WxKind)(ud >> 8);
  lv_area_t box;
  lv_obj_get_coords(obj, &box);

  const int w = lv_area_get_width(&box), h = lv_area_get_height(&box);

  lv_draw_rect_dsc_t d;
  lv_draw_rect_dsc_init(&d);
  d.bg_opa = LV_OPA_COVER;

  // ทุกชิ้นวัดจากขนาดฉาก ไม่ใช่พิกเซลตายตัว — ฉากจะได้ย้ายที่/เปลี่ยนขนาดโดยไม่ต้องแก้เลข
  // ของทั้งหมดอยู่ครึ่งบน ครึ่งล่างเป็นที่ของตัวหนังสือ เมฆกับคำจะได้ไม่ต้องแย่งที่กัน
  // ฟ้าปิดก็ไม่มีดวงให้เห็น — ดวงอาทิตย์ส่องผ่านเมฆฝนคือจอที่เถียงตัวเอง
  if (wx == WX_CLEAR) {
    const int r = h / 7;
    const int cx = box.x2 - w / 7, cy = box.y1 + r + h / 12;
    d.radius = LV_RADIUS_CIRCLE;
    d.bg_color = lv_color_hex(kSkyDisc[p]);
    lv_area_t disc = {cx - r, cy - r, cx + r, cy + r};
    lv_draw_rect(layer, &d, &disc);
  }

  // ดาวเฉพาะตอนกลางคืนที่ฟ้าเปิด — ฟ้ามืดที่ไม่มีอะไรเลยอ่านเหมือนกล่องดำที่ลืมวาด
  if (p == SKY_NIGHT && wx == WX_CLEAR) {
    d.bg_color = lv_color_hex(0xF2F5FF);
    const struct { float x, y; } stars[] = {{0.12f, 0.16f}, {0.28f, 0.30f}, {0.55f, 0.12f},
                                            {0.68f, 0.34f}, {0.86f, 0.44f}};
    for (auto& s : stars) {
      const int x = box.x1 + (int)(w * s.x), y = box.y1 + (int)(h * s.y);
      lv_area_t dot = {x, y, x + 2, y + 2};
      lv_draw_rect(layer, &d, &dot);
    }
  }

  // เมฆ = แท่งมนกับก้อนกลมสองก้อนคนละขนาด — ก้อนเดียวได้เงาเป็นแท่งขนมปัง ไม่ใช่เมฆ
  // ลอยตามเวลาจริง (millis) ไม่ใช่ตามลูปมาสคอต เพราะลูปนั้นยืด-หดตามโควตาไปแล้ว
  const float t = millis() / 1000.0f;
  d.bg_color = lv_color_hex(wx >= WX_RAIN ? kSkyCloudWet[p] : kSkyCloud[p]);
  const int bar_h = h / 11;
  // เมฆลอยต่ำ ใกล้เส้นขอบฟ้า — ครึ่งบนซ้ายเป็นที่ของตัวหนังสือ เมฆลอยผ่านคำแล้วอ่านไม่ออก
  // ฟ้าปิดได้ก้อนที่สาม ไม่ใช่แค่เปลี่ยนสี — "เมฆเยอะขึ้น" อ่านออกจากมุมสายตา สีไม่
  const struct { float y, w, speed; } clouds[] = {
      {0.62f, 0.26f, 4.5f}, {0.78f, 0.18f, 2.8f}, {0.70f, 0.22f, 6.0f}};
  const int cloudN = wx == WX_CLEAR ? 2 : 3;
  for (int ci = 0; ci < cloudN; ci++) {
    const auto& c = clouds[ci];
    const int cw = (int)(w * c.w), span = w + cw;
    // เข้าจากนอกจอซ้ายไปออกนอกจอขวาแล้ววนใหม่ — ก้อนที่สองเริ่มคนละที่ จะได้ไม่เดินคู่กัน
    const int x = box.x1 - cw + (int)fmodf(t * c.speed + c.y * span * 2, (float)span);
    const int y = box.y1 + (int)(h * c.y);
    d.radius = bar_h / 2;
    lv_area_t bar = {x, y, x + cw, y + bar_h};
    lv_draw_rect(layer, &d, &bar);
    d.radius = LV_RADIUS_CIRCLE;
    const int r1 = bar_h, r2 = bar_h * 2 / 3;
    lv_area_t puff1 = {x + cw / 4 - r1, y - r1, x + cw / 4 + r1, y + r1};
    lv_area_t puff2 = {x + cw * 3 / 5 - r2, y - r2, x + cw * 3 / 5 + r2, y + r2};
    lv_draw_rect(layer, &d, &puff1);
    lv_draw_rect(layer, &d, &puff2);
  }

  // ฝนเป็นเส้นตกจากขอบบนถึงขอบล่าง ไม่ใช่จากใต้ก้อนเมฆ — เมฆบนจอมีสามก้อน แต่ฝนจริงตกทั้งฟ้า
  if (wx >= WX_RAIN) {
    d.radius = 0;
    d.bg_color = lv_color_hex(p == SKY_DAY ? 0x6E93C4 : 0x9FB6DC);
    const int len = h / 9;
    const float fall = wx == WX_STORM ? 150.0f : 95.0f;
    for (int i = 0; i < 18; i++) {
      const int x = box.x1 + (i * 53) % w;  // 53 เป็นจำนวนเฉพาะ เส้นจะได้ไม่เรียงเป็นแถว
      const int y = box.y1 - len + (int)fmodf(t * (fall + (i % 4) * 22) + i * 41.0f,
                                              (float)(h + len));
      lv_area_t drop = {x, y < box.y1 ? box.y1 : y, x + 1, y + len > box.y2 ? box.y2 : y + len};
      if (drop.y2 > drop.y1) lv_draw_rect(layer, &d, &drop);
    }
  }
}

// ฉากฟ้าหนึ่งผืน — พื้นไล่สีเป็น style ของกล่อง ส่วนดวง/ดาว/เมฆวาดใน draw event
// ฝากไว้กับตัวจับเวลา 80 มิลลิฯ ตัวเดียวกับมาสคอต เมฆจะได้ลอยโดยไม่ต้องมี timer ใบที่สอง
static lv_obj_t* makeSkyBand(lv_obj_t* parent, int w, int h, SkyPhase p, WxKind wx) {
  lv_obj_t* sky = plainBox(parent, w, h);
  lv_obj_add_event_cb(sky, mascotDeleted, LV_EVENT_DELETE, nullptr);
  if (gMascotN < (int)(sizeof(gMascots) / sizeof(gMascots[0]))) gMascots[gMascotN++] = sky;
  if (!mascotTimer) mascotTimer = lv_timer_create(mascotTick, 80, nullptr);
  lv_obj_set_style_bg_opa(sky, LV_OPA_COVER, 0);
  lv_obj_set_style_bg_color(sky, lv_color_hex(kSkyTop[p]), 0);
  lv_obj_set_style_bg_grad_color(sky, lv_color_hex(kSkyBot[p]), 0);
  lv_obj_set_style_bg_grad_dir(sky, LV_GRAD_DIR_VER, 0);
  lv_obj_set_style_radius(sky, 12, 0);
  lv_obj_set_user_data(sky, (void*)(intptr_t)(p | (wx << 8)));
  lv_obj_add_event_cb(sky, skyDraw, LV_EVENT_DRAW_MAIN_END, nullptr);
  return sky;
}

static void dayClicked(lv_event_t* e) {
  int day = (int)(intptr_t)lv_obj_get_user_data((lv_obj_t*)lv_event_get_current_target(e));
  if (day < 1) return;

  int wd = weekdayOf(gCal.y, gCal.m, day);

  char buf[128];
  snprintf(buf, sizeof(buf), "%d %s %d", day, kThaiMonths[gCal.m - 1], gCal.y + 543);
  setThaiText(detailTitle, "ปฏิทิน");
  setThaiText(detailValue, buf);

  const char* hol = holidayOf(day);
  bool buddha = gCal.buddhaMask & (1UL << day);
  snprintf(buf, sizeof(buf), "วัน%s%s%s%s", kThaiDays[wd],
           hol ? " · " : "", hol ? hol : "",
           buddha ? (hol ? "\nวันพระ" : " · วันพระ") : "");
  if (!hol && !buddha) snprintf(buf, sizeof(buf), "วัน%s", kThaiDays[wd]);
  String text = buf;
  for (int i = 0; i < gCal.evN; i++) {
    if (gCal.evDay[i] != day) continue;
    text += "\n";
    if (gCal.evTime[i][0]) { text += gCal.evTime[i]; text += " · "; }
    text += gCal.evLabel[i];
  }
  setThaiText(detailText, text.c_str());

  if (vizBox) { lv_obj_delete(vizBox); vizBox = nullptr; }
  if (skyBg) { lv_obj_delete(skyBg); skyBg = nullptr; }  // เปิดวันใหม่ = ฟ้าใหม่

  // ฉากฟ้าของวันนั้น — ชั่วโมงมาจากนัดแรกที่มีเวลา ไม่มีนัดก็เป็นฟ้ากลางวัน
  int first = -1;
  for (int i = 0; i < gCal.evN; i++) {
    if (gCal.evDay[i] == day) { first = i; break; }
  }
  const char* headTime = (first >= 0 && gCal.evTime[first][0]) ? gCal.evTime[first] : nullptr;

  // วันนี้ใช้ชั่วโมง *ตอนนี้* — เปิดหน้าเดิมตอนเช้ากับตอนค่ำต้องได้คนละฟ้า ไม่งั้นไม่ใช่ฉากของวัน
  // วันอื่นใช้ชั่วโมงของนัดแรก ไม่มีนัดก็เที่ยงวัน (ไม่ใช่เที่ยงคืน — วันเปล่าไม่ได้แปลว่ามืด)
  time_t nowSec = time(nullptr);
  struct tm tmNow;
  localtime_r(&nowSec, &tmNow);
  struct tm tmDay = tmNow, tmToday = tmNow;
  tmDay.tm_year = gCal.y - 1900;
  tmDay.tm_mon = gCal.m - 1;
  tmDay.tm_mday = day;
  tmDay.tm_hour = tmToday.tm_hour = 12;
  tmDay.tm_min = tmToday.tm_min = tmDay.tm_sec = tmToday.tm_sec = 0;
  const int dayOff = (int)((mktime(&tmDay) - mktime(&tmToday)) / 86400);

  const int hour = dayOff == 0 ? tmNow.tm_hour : headTime ? atoi(headTime) : 12;
  const SkyPhase p = skyPhaseAt(hour);
  // สภาพอากาศมาจากพยากรณ์ที่การ์ดอากาศดึงมาแล้ว 8 วัน — นอกช่วงนั้นไม่มีใครรู้ ให้ฟ้าเปิดไว้
  const WxKind wx = (dayOff >= 0 && dayOff < gWeather.fcN) ? wxFromCode(gWeather.fcCode[dayOff])
                                                           : WX_CLEAR;
  // ฟ้าเป็นพื้นหลังของทั้งหน้า ไม่ใช่แถบในหน้า — วันที่กับรายละเอียดนั่งอยู่บนฟ้าเลย
  // ต้องกัน IGNORE_LAYOUT ไว้ ไม่งั้น flex ของ detailView จะนับเป็นคอลัมน์ที่สามแล้วดัน nav ตกจอ
  skyBg = makeSkyBand(detailView, kBodyW, 320, p, wx);
  lv_obj_add_flag(skyBg, LV_OBJ_FLAG_IGNORE_LAYOUT);
  lv_obj_set_style_radius(skyBg, 0, 0);
  lv_obj_set_pos(skyBg, 0, 0);
  lv_obj_move_to_index(skyBg, 0);  // ลูกคนแรก = วาดก่อน = อยู่หลังทุกอย่าง

  lv_obj_set_style_text_color(detailTitle, lv_color_hex(kSkyInkDim[p]), 0);
  lv_obj_set_style_text_color(detailValue, lv_color_hex(kSkyInk[p]), 0);
  lv_obj_set_style_text_color(detailText, lv_color_hex(kSkyInk[p]), 0);

  for (lv_obj_t* o : {detailTitle, detailValue, detailText}) lv_obj_remove_flag(o, LV_OBJ_FLAG_HIDDEN);
  lv_obj_scroll_to_y(detailBody, 0, LV_ANIM_OFF);
  lv_obj_remove_flag(detailView, LV_OBJ_FLAG_HIDDEN);
}

// ตารางปฏิทินรายเดือน 7x6 — วันนี้ไฮไลต์ วันหยุดเป็นสีแดง วันพระมีจุดใต้ตัวเลข
static void openMonthView() {
  if (!gCal.m) return;
  if (monthGrid) lv_obj_delete(monthGrid);

  const int cellW = kGraphW / 7, cellH = 30;
  // 64 = หัวเดือน + ระยะหายใจ + แถวชื่อวัน, ท้ายเผื่อ 24 ให้ legend ไม่โดนกล่องตัดขาด
  const int kGridTop = 64;
  monthGrid = plainBox(monthBody, kGraphW, kGridTop + cellH * 6 + 24);
  lv_obj_remove_flag(monthGrid, LV_OBJ_FLAG_EVENT_BUBBLE);  // แตะช่องว่างไม่ต้องปิดหน้า

  lv_obj_t* title = lv_label_create(monthGrid);
  lv_obj_set_style_text_font(title, &thai22, 0);
  lv_obj_set_style_text_color(title, lv_color_hex(C_TEXT), 0);
  char buf[48];
  snprintf(buf, sizeof(buf), "%s %d", kThaiMonthsFull[gCal.m - 1], gCal.y + 543);
  setThaiText(title, buf);
  lv_obj_set_pos(title, 0, 0);

  // ปุ่มเลื่อนเดือนอยู่ในเนื้อหา ไม่ใช่แถบ nav ขวา — แถบนั้นสงวนไว้ให้ ปิด/เลื่อนจอ
  const struct { const char* icon; int delta; int x; } steps[] = {
    {LV_SYMBOL_LEFT, -1, kGraphW - 88},
    {LV_SYMBOL_RIGHT, 1, kGraphW - 40},
  };
  for (const auto& st : steps) {
    lv_obj_t* b = lv_button_create(monthGrid);
    lv_obj_set_size(b, 40, 32);
    lv_obj_set_style_bg_color(b, lv_color_hex(0x2A3556), 0);
    lv_obj_set_style_radius(b, 8, 0);
    lv_obj_set_ext_click_area(b, 6);
    lv_obj_set_pos(b, st.x, 0);
    lv_obj_set_user_data(b, (void*)(intptr_t)st.delta);
    lv_obj_add_event_cb(b, [](lv_event_t* e) {
      void* d = lv_obj_get_user_data((lv_obj_t*)lv_event_get_current_target(e));
      lv_async_call(monthStep, d);
    }, LV_EVENT_PRESSED, nullptr);

    lv_obj_t* ic = lv_label_create(b);
    lv_label_set_text(ic, st.icon);
    lv_obj_set_style_text_color(ic, lv_color_hex(0xB9C4E6), 0);
    lv_obj_center(ic);
  }

  for (int c = 0; c < 7; c++) {
    lv_obj_t* w = lv_label_create(monthGrid);
    lv_obj_set_style_text_font(w, &thai14, 0);
    lv_obj_set_style_text_color(w, lv_color_hex(c == 0 ? 0xF87171 : C_MUTED), 0);
    lv_obj_set_style_text_align(w, LV_TEXT_ALIGN_CENTER, 0);
    lv_obj_set_width(w, cellW);
    setThaiText(w, kThaiDayShort[c]);
    lv_obj_set_pos(w, c * cellW, kGridTop - 20);
  }

  time_t nowSec = time(nullptr);
  struct tm tmNow;
  localtime_r(&nowSec, &tmNow);
  bool thisMonth = (gCal.y == tmNow.tm_year + 1900 && gCal.m == tmNow.tm_mon + 1);
  int firstWd = weekdayOf(gCal.y, gCal.m, 1);
  int total = daysInMonth(gCal.y, gCal.m);

  for (int day = 1; day <= total; day++) {
    int slot = firstWd + day - 1;
    int col = slot % 7, row = slot / 7;
    bool isToday = thisMonth && day == tmNow.tm_mday;
    const char* hol = holidayOf(day);
    bool buddha = gCal.buddhaMask & (1UL << day);
    int evIdx = -1;
    for (int i = 0; i < gCal.evN; i++) {
      if (gCal.evDay[i] == day) { evIdx = i; break; }
    }

    lv_obj_t* cell = plainBox(monthGrid, cellW - 2, cellH - 2);
    lv_obj_remove_flag(cell, LV_OBJ_FLAG_EVENT_BUBBLE);
    lv_obj_add_flag(cell, LV_OBJ_FLAG_CLICKABLE);
    lv_obj_set_ext_click_area(cell, 2);
    lv_obj_set_user_data(cell, (void*)(intptr_t)day);
    lv_obj_add_event_cb(cell, dayClicked, LV_EVENT_CLICKED, nullptr);
    lv_obj_set_pos(cell, col * cellW + 1, kGridTop + row * cellH);
    if (isToday) {
      lv_obj_set_style_bg_opa(cell, LV_OPA_COVER, 0);
      lv_obj_set_style_bg_color(cell, lv_color_hex(C_WARN), 0);
      lv_obj_set_style_radius(cell, 8, 0);
    }

    // ระดับพลังสาจูเป็นพื้นจาง ๆ ของช่อง ไม่ใช่แถบ — แถบกินขอบล่างซึ่งเป็นที่ของจุดวันพระ/นัด
    // และโชว์เฉพาะวันที่สุดขั้ว (พลังดี/ควรระวัง) เพราะถ้าระบายทุกวันจะไม่เหลือสัญญาณอะไรเลย
    int sajuLv = gCal.sajuLv[day];
    if (!isToday && (sajuLv == 0 || sajuLv == 2)) {
      lv_obj_set_style_bg_opa(cell, 46, 0);
      lv_obj_set_style_bg_color(cell, lv_color_hex(sajuColor(sajuLv)), 0);
      lv_obj_set_style_radius(cell, 8, 0);
    }

    lv_obj_t* num = lv_label_create(cell);
    lv_obj_set_style_text_font(num, &thai18, 0);
    lv_obj_set_style_text_color(
        num, lv_color_hex(isToday ? C_BG : hol ? 0xF87171 : C_TEXT), 0);
    lv_label_set_text_fmt(num, "%d", day);
    lv_obj_align(num, LV_ALIGN_TOP_MID, 0, buddha ? -1 : 2);

    // จุดใต้ตัวเลข — วันพระซ้าย นัดจากปฏิทินภายนอกขวา วันเดียวเป็นได้ทั้งคู่
    if (buddha) {
      lv_obj_t* dot = plainBox(cell, 4, 4);
      lv_obj_set_style_bg_opa(dot, LV_OPA_COVER, 0);
      lv_obj_set_style_bg_color(dot, lv_color_hex(isToday ? C_BG : 0x60A5FA), 0);
      lv_obj_set_style_radius(dot, 2, 0);
      lv_obj_align(dot, LV_ALIGN_BOTTOM_MID, buddha && evIdx >= 0 ? -5 : 0, -1);
    }
    if (evIdx >= 0) {
      lv_obj_t* dot = plainBox(cell, 4, 4);
      lv_obj_set_style_bg_opa(dot, LV_OPA_COVER, 0);
      lv_obj_set_style_bg_color(dot, lv_color_hex(gCal.feedColor[gCal.evFeed[evIdx] & 3]), 0);
      lv_obj_set_style_radius(dot, 2, 0);
      lv_obj_align(dot, LV_ALIGN_BOTTOM_MID, buddha ? 5 : 0, -1);
    }
  }

  lv_obj_t* legend = lv_label_create(monthGrid);
  lv_obj_set_style_text_font(legend, &thai14, 0);
  lv_obj_set_style_text_color(legend, lv_color_hex(C_MUTED), 0);
  setThaiText(legend, gCal.sajuLv[gCal.today] >= 0
                          ? "แดง = วันหยุด · จุดน้ำเงิน = วันพระ · พื้นเขียว/แดง = พลังวันนั้น"
                          : "แดง = วันหยุด · จุดน้ำเงิน = วันพระ · แตะวันเพื่อดูรายละเอียด");
  lv_obj_set_pos(legend, 0, kGridTop + cellH * 6 + 4);

  lv_obj_scroll_to_y(monthBody, 0, LV_ANIM_OFF);
  lv_obj_remove_flag(monthView, LV_OBJ_FLAG_HIDDEN);
}

static void showStockViz() {
  if (!vizBox) return;
  lv_obj_clean(vizBox);
  drawPrice(vizBox, gStockCur);
  if (!gStockPaging || gMarket.n < 2) return;

  lv_obj_t* pager = plainBox(vizBox, kGraphW, 44);
  lv_obj_remove_flag(pager, LV_OBJ_FLAG_EVENT_BUBBLE);  // แตะแถบนี้ไม่ควรปิดหน้า

  lv_obj_t* pos = lv_label_create(pager);
  lv_obj_set_style_text_font(pos, &thai18, 0);
  lv_obj_set_style_text_color(pos, lv_color_hex(C_MUTED), 0);
  lv_obj_set_style_text_align(pos, LV_TEXT_ALIGN_CENTER, 0);
  lv_obj_set_width(pos, kGraphW);
  lv_label_set_text_fmt(pos, "%d / %d", gMarket.cur + 1, gMarket.n);
  lv_obj_set_pos(pos, 0, 12);

  const struct { const char* icon; int delta; bool left; } steps[] = {
    {LV_SYMBOL_LEFT, -1, true}, {LV_SYMBOL_RIGHT, 1, false},
  };
  for (const auto& st : steps) {
    lv_obj_t* b = lv_button_create(pager);
    lv_obj_set_size(b, 56, 40);
    lv_obj_set_style_bg_color(b, lv_color_hex(0x2A3556), 0);
    lv_obj_set_style_radius(b, 9, 0);
    lv_obj_set_ext_click_area(b, 6);
    lv_obj_set_pos(b, st.left ? 0 : kGraphW - 56, 0);
    lv_obj_set_user_data(b, (void*)(intptr_t)st.delta);
    lv_obj_add_event_cb(b, [](lv_event_t* e) {
      lv_async_call(stockStep, lv_obj_get_user_data((lv_obj_t*)lv_event_get_current_target(e)));
    }, LV_EVENT_PRESSED, nullptr);

    lv_obj_t* ic = lv_label_create(b);
    lv_label_set_text(ic, st.icon);
    lv_obj_set_style_text_color(ic, lv_color_hex(0xB9C4E6), 0);
    lv_obj_center(ic);
  }
}

static void cardClicked(lv_event_t* e) {
  // ponytail: current_target ไม่ใช่ target — กราฟในการ์ด bubble event ขึ้นมา
  // ถ้าใช้ target จะได้ตัวกราฟแล้ว lv_label_get_text assert ตาย
  lv_obj_t* card = (lv_obj_t*)lv_event_get_current_target(e);
  int cardIdx = (int)(intptr_t)lv_obj_get_user_data(card);
  if (cardIdx == kPomoIdx) { openPomoView(); return; }
  // กำลังเตือนอยู่ → แตะ = ปิดเสียงอย่างเดียว จบในจังหวะเดียว
  // เด้งเข้า detail ต่อจะกลายเป็นว่าปิดเตือนแล้วต้องกดปิดหน้าอีกที ทั้งที่ตั้งใจแค่ "รับทราบ"
  // อยากอ่านรายละเอียดค่อยแตะซ้ำตอนไม่ได้กระพริบ
  if (cardIdx == kRemindIdx && alarmMsg) {
    alarmMsg = nullptr;
    return;
  }
  // การ์ดปฏิทินเข้าหน้าเดือนก่อน แล้วค่อยแตะรายวันเข้า detail
  if (cardIdx >= 0 && cardIdx < cardCount && cardViz[cardIdx].kind == VIZ_CALENDAR) {
    openMonthView();
    return;
  }
  lv_label_set_text(detailTitle, lv_label_get_text(lv_obj_get_child(card, 0)));
  lv_label_set_text(detailValue, lv_label_get_text(lv_obj_get_child(card, 1)));
  lv_obj_t* third = lv_obj_get_child(card, 2);
  lv_label_set_text(detailText, third ? lv_label_get_text(third) : "");

  // การ์ดอื่นใช้หน้า detail ใบเดียวกัน — ต้องเก็บฟ้ากับสีหมึกของหน้าวันคืนให้หมด
  if (skyBg) { lv_obj_delete(skyBg); skyBg = nullptr; }
  lv_obj_set_style_text_color(detailTitle, lv_color_hex(C_MUTED), 0);
  lv_obj_set_style_text_color(detailValue, lv_color_hex(C_TEXT), 0);
  lv_obj_set_style_text_color(detailText, lv_color_hex(0xB9C4E6), 0);

  if (vizBox) { lv_obj_delete(vizBox); vizBox = nullptr; }
  int idx = (int)(intptr_t)lv_obj_get_user_data(card);
  if (idx >= 0 && idx < cardCount && cardViz[idx].kind != VIZ_NONE) {
    vizBox = lv_obj_create(detailBody);
    lv_obj_set_size(vizBox, kGraphW, LV_SIZE_CONTENT);
    lv_obj_set_style_bg_opa(vizBox, LV_OPA_TRANSP, 0);
    lv_obj_set_style_border_width(vizBox, 0, 0);
    lv_obj_set_style_pad_all(vizBox, 0, 0);
    lv_obj_set_flex_flow(vizBox, LV_FLEX_FLOW_COLUMN);
    lv_obj_add_flag(vizBox, LV_OBJ_FLAG_EVENT_BUBBLE);  // แตะกราฟก็ปิดหน้าได้

    switch (cardViz[idx].kind) {
      case VIZ_TOKENS:
        if (cardViz[idx].quotaPct >= 0) drawQuota(vizBox, cardViz[idx]);
        drawBars(vizBox, cardViz[idx]);
        break;
      case VIZ_HOURLY: drawWeatherHeader(vizBox); drawRainHours(vizBox); drawForecast(vizBox); break;
      case VIZ_SAJU:   drawSaju(vizBox); break;
      case VIZ_CLAUDE: drawClaude(vizBox); break;
      case VIZ_SCORE:  drawScore(vizBox, cardViz[idx]); break;
      case VIZ_PRICE:
        gStockCur = cardViz[idx];
        gStockPaging = cardViz[idx].isMarket;
        showStockViz();
        break;
      default: break;
    }
    lv_obj_move_to_index(detailText, -1);  // vizBox สร้างทีหลัง ต้องดันคำอธิบายลงท้ายเสมอ
  }
  // อากาศเนื้อหาแน่น — ตัดหัวข้อทิ้งแล้วย่อบรรทัดค่าลง ให้จบในจอเดียวไม่ต้องเลื่อน
  bool weather = idx >= 0 && idx < cardCount && cardViz[idx].kind == VIZ_HOURLY;
  // อากาศมี header ของตัวเองใน vizBox — หัวมาตรฐาน 3 บรรทัดซ้ำซ้อน ซ่อนทิ้ง
  for (lv_obj_t* o : {detailTitle, detailValue, detailText}) {
    if (weather) lv_obj_add_flag(o, LV_OBJ_FLAG_HIDDEN);
    else lv_obj_remove_flag(o, LV_OBJ_FLAG_HIDDEN);
  }

  lv_obj_scroll_to_y(detailBody, 0, LV_ANIM_OFF);  // เปิดการ์ดใหม่ต้องเริ่มอ่านจากบน
  lv_obj_remove_flag(detailView, LV_OBJ_FLAG_HIDDEN);

}

static const int kCardW = 198;
static const int kCardH = 104;

// เส้นแนวโน้มบางในการ์ด — ไม่มีกรอบ ไม่มีตาราง ให้รูปทรงเส้นเล่าเรื่องอย่างเดียว
static void addSpark(lv_obj_t* card, const CardViz& viz) {
  lv_obj_t* chart = lv_chart_create(card);
  lv_obj_set_size(chart, kCardW - 20, 34);
  lv_obj_align(chart, LV_ALIGN_BOTTOM_MID, 0, -6);
  lv_chart_set_type(chart, LV_CHART_TYPE_LINE);
  lv_chart_set_point_count(chart, viz.sparkN);
  lv_chart_set_div_line_count(chart, 0, 0);
  lv_obj_set_style_bg_opa(chart, LV_OPA_TRANSP, 0);
  lv_obj_set_style_border_width(chart, 0, 0);
  lv_obj_set_style_pad_all(chart, 0, 0);
  lv_obj_set_style_size(chart, 0, 0, LV_PART_INDICATOR);
  lv_obj_set_style_line_width(chart, 3, LV_PART_ITEMS);
  lv_obj_set_style_line_rounded(chart, true, LV_PART_ITEMS);
  lv_obj_clear_flag(chart, LV_OBJ_FLAG_CLICKABLE);
  lv_obj_add_flag(chart, LV_OBJ_FLAG_EVENT_BUBBLE);

  float lo = viz.spark[0], hi = viz.spark[0];
  for (int i = 0; i < viz.sparkN; i++) { lo = min(lo, viz.spark[i]); hi = max(hi, viz.spark[i]); }
  if (hi - lo < 0.01f) hi = lo + 1;  // เส้นแบนสนิทจะหายไปกลางกราฟ ดันช่วงให้เห็นเส้น
  lv_chart_set_range(chart, LV_CHART_AXIS_PRIMARY_Y, (int32_t)(lo * 100), (int32_t)(hi * 100));

  lv_chart_series_t* ser = lv_chart_add_series(chart, lv_color_hex(viz.accent), LV_CHART_AXIS_PRIMARY_Y);
  for (int i = 0; i < viz.sparkN; i++) lv_chart_set_next_value(chart, ser, (int32_t)(viz.spark[i] * 100));
}


// นัดทั้งวันนับเป็น "วัน" ไม่ใช่ "ชั่วโมง" — backend ส่ง at = เที่ยงคืนของวันนั้น
// วันหยุดของวันนี้จึงมี secs ติดลบได้ และต้องอ่านว่า "วันนี้" ไม่ใช่ของที่เลยไปแล้ว
enum CountdownKind : uint8_t { CD_NOW, CD_MIN, CD_HOUR, CD_DAY, CD_TODAY, CD_TOMORROW };
static constexpr CountdownKind countdownKind(long secs, bool allDay) {
  return allDay ? (secs <= 0 ? CD_TODAY : secs <= 86400 ? CD_TOMORROW : CD_DAY)
                : (secs <= 60 ? CD_NOW : secs < 3600 ? CD_MIN : secs < 86400 ? CD_HOUR : CD_DAY);
}
static_assert(countdownKind(43 * 60, false) == CD_MIN, "");
static_assert(countdownKind(-10, true) == CD_TODAY, "วันหยุดวันนี้ต้องไม่กลายเป็นของที่ผ่านไปแล้ว");
static_assert(countdownKind(86400, true) == CD_TOMORROW, "");
static_assert(countdownKind(3 * 86400, false) == CD_DAY, "");
static_assert(countdownKind(30, false) == CD_NOW, "");

static void fmtCountdown(char* out, size_t n, long secs, bool allDay) {
  const long mins = secs / 60;
  switch (countdownKind(secs, allDay)) {
    case CD_NOW:      snprintf(out, n, "ถึงเวลาแล้ว"); return;
    case CD_MIN:      snprintf(out, n, "อีก %ld นาที", mins); return;
    case CD_TODAY:    snprintf(out, n, "วันนี้"); return;
    case CD_TOMORROW: snprintf(out, n, "พรุ่งนี้"); return;
    case CD_DAY:      snprintf(out, n, "อีก %ld วัน", (secs + 86399) / 86400); return;
    default:
      if (mins % 60) snprintf(out, n, "อีก %ld ชม. %ld น.", mins / 60, mins % 60);
      else snprintf(out, n, "อีก %ld ชม.", mins / 60);
  }
}

// ป้ายนับถอยหลังบนการ์ด — updateClock เขียนทับทุกนาที ไม่ต้องรอรอบ refresh ใหญ่ 5 นาที
static lv_obj_t* calCountdown = nullptr;
static void tickCountdown() {
  if (!calCountdown || !gCal.nextAt) return;
  const time_t now = time(nullptr);
  if (now < 1000000000) return;  // ยังไม่ได้เวลาจริงจาก NTP — ทิ้งค่าเดิมไว้ดีกว่าโกหก
  char buf[24];
  fmtCountdown(buf, sizeof(buf), (long)gCal.nextAt - (long)now, gCal.nextTime[0] == '\0');
  if (strcmp(lv_label_get_text(calCountdown), buf)) setThaiText(calCountdown, buf);
}

static void addCard(const char* title, const char* value, const char* detail, const char* tone, int vizIndex) {
  CardViz& viz = cardViz[vizIndex];
  viz.accent = toneColor(tone);

  lv_obj_t* card = lv_obj_create(cardList);
  lv_obj_set_size(card, kCardW, kCardH);
  lv_obj_add_flag(card, LV_OBJ_FLAG_CLICKABLE);
  lv_obj_clear_flag(card, LV_OBJ_FLAG_SCROLLABLE);
  lv_obj_set_user_data(card, (void*)(intptr_t)vizIndex);
  lv_obj_add_event_cb(card, cardClicked, LV_EVENT_CLICKED, nullptr);
  lv_obj_set_style_bg_color(card, lv_color_hex(C_CARD), 0);
  lv_obj_set_style_border_width(card, 0, 0);
  lv_obj_set_style_radius(card, 14, 0);
  lv_obj_set_style_pad_all(card, 0, 0);

  lv_obj_t* t = lv_label_create(card);
  lv_obj_set_style_text_font(t, &thai18, 0);
  lv_obj_set_style_text_color(t, lv_color_hex(C_MUTED), 0);
  lv_obj_set_size(t, kCardW - 20, 20);  // สูง 1 บรรทัด ไม่งั้น LONG_DOT ยัง wrap ได้
  lv_label_set_long_mode(t, LV_LABEL_LONG_DOT);
  setThaiText(t, title);
  lv_obj_align(t, LV_ALIGN_TOP_LEFT, 10, 8);

  lv_obj_t* v = lv_label_create(card);
  lv_obj_set_style_text_font(v, &thai22, 0);
  lv_obj_set_style_text_color(v, lv_color_hex(C_TEXT), 0);
  lv_obj_set_size(v, kCardW - 20, 26);
  lv_label_set_long_mode(v, LV_LABEL_LONG_DOT);
  setThaiText(v, value);
  lv_obj_align(v, LV_ALIGN_TOP_LEFT, 10, 28);

  lv_obj_t* d = lv_label_create(card);
  lv_obj_add_flag(d, LV_OBJ_FLAG_HIDDEN);  // เก็บไว้ให้หน้า detail อ่าน ไม่โชว์บนการ์ด
  setThaiText(d, detail);

  // การ์ด Claude โชว์มาสคอตแทนกราฟ — ท่าทางบอกสถานะได้เร็วกว่าอ่านตัวหนังสือ
  if (viz.kind == VIZ_CLAUDE) {
    // มาสคอตอยู่แถวล่าง (y 54..100) ส่วนข้อความอยู่แถวบน (y 8..54) — คนละชั้น ไม่ต้องหลบกัน
    // ให้ข้อความกินความกว้างเต็มใบเหมือนการ์ดอื่น จะได้เห็นชื่อโปรเจกต์ไม่ใช่ "fi..."
    lv_obj_t* m = makeMascot(card, kMascotCardPx);
    lv_obj_align(m, LV_ALIGN_BOTTOM_RIGHT, -6, -4);
  } else if (viz.kind == VIZ_CALENDAR && gCal.nextAt) {
    // วันที่วันนี้อยู่บนหัวจอแล้ว การ์ดเลยเอาที่ไปบอก "นัดถัดไป" ซึ่งเป็นของที่ยังไม่รู้
    const bool allDay = gCal.nextTime[0] == '\0';
    if (allDay) {
      // ทั้งวันไม่มีเวลาให้โชว์ — ป้ายค่าหลักเป็นตัวนับเอง จะได้ไม่มีคำว่า "ทั้งวัน" ลอย ๆ
      calCountdown = v;
    } else {
      setThaiText(v, gCal.nextTime);
      calCountdown = lv_label_create(card);
      lv_obj_set_style_text_font(calCountdown, &thai14, 0);
      lv_obj_set_style_text_color(calCountdown, lv_color_hex(C_WARN), 0);
      lv_obj_align(calCountdown, LV_ALIGN_TOP_RIGHT, -10, 34);
      setThaiText(calCountdown, "");
    }
    tickCountdown();

    // ชื่อนัดสองบรรทัดเต็มความกว้าง — ฉากฟ้าอยู่หน้า detail ที่มีที่พอจะเป็นภาพจริง
    lv_obj_t* name = lv_label_create(card);
    lv_obj_set_style_text_font(name, &thai14, 0);
    lv_obj_set_style_text_color(name, lv_color_hex(C_MUTED), 0);
    lv_obj_set_size(name, kCardW - 20, 40);
    lv_label_set_long_mode(name, LV_LABEL_LONG_DOT);
    setThaiText(name, gCal.nextLabel);
    lv_obj_align(name, LV_ALIGN_TOP_LEFT, 10, 58);
  } else if (viz.sparkN > 1) {
    // การ์ดที่ไม่มีเส้นแนวโน้มให้ค่าอยู่กลางการ์ด จะได้ดูตั้งใจ ไม่ใช่ว่างเพราะลืม
    addSpark(card, viz);
  } else {
    lv_obj_align(v, LV_ALIGN_LEFT_MID, 10, 6);
  }
}

// สองใบนี้ไม่ได้มาจากหลังบ้าน — วางตายตัวที่ช่อง 3-4 (หลังการ์ดหลังบ้าน 2 ใบแรก)
// /manage เลื่อนหรือซ่อนไม่ได้ตั้งใจ — อยากได้ตลอดโดยไม่ต้องพึ่งหลังบ้าน
static const int kLocalAfter = 2;
static void addLocalCards() {
  if (cardCount + 2 > kMaxCards) return;
  char t[8];
  fmtMMSS(t, sizeof(t), pomoLeft());

  // คำอธิบายต้องสะกดตามค่าที่หลังบ้านส่งมาจริง ไม่งั้นตั้งที่ /manage แล้วหน้า detail โกหก
  char pomoDetail[80], remindDetail[200];
  snprintf(pomoDetail, sizeof(pomoDetail),
           "แตะเพื่อเปิดหน้าจับเวลา ทำงาน %d นาที พัก %d นาที", cfgWorkMin, cfgBreakMin);
  snprintf(remindDetail, sizeof(remindDetail),
           "กินน้ำ ทุก %d นาที %d:%02d-%d:%02d\nข้าวเที่ยง %d:%02d\nเลิกงาน %d:%02d\n"
           "ตอนกระพริบ แตะการ์ดครั้งเดียวเพื่อปิด · ไม่แตะก็เงียบเองใน 2 นาที",
           cfgWaterEvery, cfgWaterFrom / 60, cfgWaterFrom % 60, cfgWaterTo / 60, cfgWaterTo % 60,
           cfgLunch / 60, cfgLunch % 60, cfgOffWork / 60, cfgOffWork % 60);

  const struct { const char* title; const char* value; const char* detail; int idx; } local[] = {
    {"โพโมโดโร", t, pomoDetail, kPomoIdx},
    {"เตือนกิจวัตร", "-", remindDetail, kRemindIdx},
  };
  for (const auto& l : local) {
    cardViz[cardCount] = CardViz{};
    addCard(l.title, l.value, l.detail, "neutral", cardCount);
    lv_obj_t* c = lv_obj_get_child(cardList, lv_obj_get_child_count(cardList) - 1);
    lv_obj_set_user_data(c, (void*)(intptr_t)l.idx);
    lv_obj_t* val = lv_obj_get_child(c, 1);  // ลูกที่ 1 = บรรทัดค่า — ให้ tick เขียนทับทุกวินาที
    if (l.idx == kPomoIdx) pomoCardVal = val;
    else remindCardVal = val;
    cardCount++;
  }
}

// ค่าความสว่างและช่วงเวลามาจากหลังบ้าน — ช่วงกลางคืนคร่อมเที่ยงคืนได้ จึงเช็คสองแบบ
static void applyBacklight(int mins) {
  bool night = nightStartMin <= nightEndMin
                   ? (mins >= nightStartMin && mins < nightEndMin)
                   : (mins >= nightStartMin || mins < nightEndMin);
  static int lastLevel = -1;
  int level = night ? briNight : briDay;
  if (level == 0 && (int32_t)(wakeUntil - millis()) > 0) level = briDay;  // ยังอยู่ในช่วงที่แตะปลุก
  screenDark = level == 0;
  if (level == lastLevel) return;
  lastLevel = level;
  ledcWrite(1, level);
}

// เส้นขอบบนขึ้นแดง = มีปัญหา — ประกาศไว้ก่อน updateClock เพราะนาฬิกาต้องเช็คก่อนเขียนทับข้อความ
static bool busyError = false;

static void updateClock(lv_timer_t*) {
  time_t now = time(nullptr);
  if (now < 1000000000) {  // ยังไม่ได้เวลาจริงจาก NTP
    lv_label_set_text(headValue, "");  // clock48 มีแค่ 0-9 : ° — ขีดจะออกมาเป็นกล่องว่าง
    tickPomodoro(-1);  // จับเวลาใช้ millis ไม่ต้องรอ NTP — เตือนกิจวัตรเท่านั้นที่ต้องรอ
    return;
  }
  struct tm tm;
  localtime_r(&now, &tm);

  char buf[8];
  strftime(buf, sizeof(buf), "%H:%M", &tm);
  lv_label_set_text(headValue, buf);

  // พ.ศ. = ค.ศ. + 543
  // ขึ้นแดงอยู่ห้ามเขียนทับ — ไม่งั้นข้อความบอกสาเหตุหายใน 1 วิ เหลือแถบแดงเปล่าที่อ่านไม่ออก
  if (!busyError)
    setThaiText(headDetail, (String("วัน") + kThaiDays[tm.tm_wday] + "ที่ " + tm.tm_mday + " " +
                             kThaiMonths[tm.tm_mon] + " " + (tm.tm_year + 1900 + 543))
                                .c_str());
  applyBacklight(tm.tm_hour * 60 + tm.tm_min);
  tickPomodoro(tm.tm_hour * 60 + tm.tm_min);
  tickCountdown();
}

// เส้นขอบบนเป็นตัวบอกสถานะตัวเดียวของทั้งเครื่อง:
//   วิ่งอำพัน = กำลังดึงข้อมูล · แดงเต็มความกว้าง = มีปัญหา · หายไป = ปกติ
// เดิมมีจุดสถานะข้างนาฬิกาด้วย แต่มันวางทับเลขและซ้ำหน้าที่กับเส้นนี้
static void busyAnimate() {
  lv_anim_t a;
  lv_anim_init(&a);
  lv_anim_set_var(&a, busyRing);
  lv_anim_set_values(&a, -130, 480);
  lv_anim_set_duration(&a, 1100);
  lv_anim_set_repeat_count(&a, LV_ANIM_REPEAT_INFINITE);
  lv_anim_set_exec_cb(&a, [](void* o, int32_t v) { lv_obj_set_x((lv_obj_t*)o, v); });
  lv_anim_start(&a);
}

static void setBusy(bool on) {
  if (!busyRing || busyError) return;  // ขึ้นแดงค้างไว้แล้วอย่าให้ตัววิ่งมาทับ
  if (on) {
    lv_obj_set_width(busyRing, 130);
    lv_obj_set_style_bg_color(busyRing, lv_color_hex(C_WARN), 0);
    busyAnimate();
    lv_obj_remove_flag(busyRing, LV_OBJ_FLAG_HIDDEN);
  } else {
    lv_anim_delete(busyRing, nullptr);
    lv_obj_add_flag(busyRing, LV_OBJ_FLAG_HIDDEN);
  }
}

static void setStatus(const char* msg, uint32_t color) {
  busyError = (color != C_UP && color != C_WARN);
  if (busyError) {
    lv_anim_delete(busyRing, nullptr);
    lv_obj_set_x(busyRing, 0);
    lv_obj_set_width(busyRing, 480);
    lv_obj_set_style_bg_color(busyRing, lv_color_hex(color), 0);
    lv_obj_remove_flag(busyRing, LV_OBJ_FLAG_HIDDEN);
  } else if (color == C_UP) {
    lv_anim_delete(busyRing, nullptr);
    lv_obj_add_flag(busyRing, LV_OBJ_FLAG_HIDDEN);
    return;  // ปกติดีก็ไม่ต้องรบกวนด้วยข้อความ
  }
  setThaiText(headDetail, msg);
  lv_obj_set_style_text_color(headDetail, lv_color_hex(color), 0);
}

static int failStreak = 0;

static bool fetchAndRender() {
  setBusy(true);
  struct Done { ~Done() { setBusy(false); } } done;  // ออกทางไหนก็ปิดวงแหวนเสมอ
  if (WiFi.status() != WL_CONNECTED) {
    setStatus("Wi-Fi หลุด", 0xF87171);
    if (++failStreak >= 10) ESP.restart();  // เน็ตไม่กลับมาเองใน 5 นาที = รีบูตแทนถอดสาย
    return false;
  }

  Serial.printf("fetch เริ่ม · heap %u\n", (unsigned)ESP.getFreeHeap());
  HTTPClient http;
  http.setTimeout(8000);
  httpBegin(http, backendUrl());
  int code = httpGet(http);
  if (code != HTTP_CODE_OK) {
    Serial.printf("http failed: %d\n", code);
    // IP เครื่อง backend อาจย้าย — ล้างทั้งแคชเราและแคชในไลบรารี mDNS
    // ล้างแค่ mdnsIp ไม่พอ: A record ของ macOS มี TTL 4500 วิ (75 นาที) ถามใหม่ก็ได้เลขเก่ากลับมา
    mdnsIp = "";
    MDNS.end();
    MDNS.begin("live-arduino");
    // โชว์ IP ของจอเองด้วย — ถ้าคนละวงกับเครื่อง backend จะเห็นทันทีจากเลขวง (192.168.x.)
    // ต่อให้รีบูตก็ไม่หาย เพราะปัญหาคืออยู่คนละ Wi-Fi ไม่ใช่ค้าง
    setStatus((String("ต่อ backend ไม่ได้ (") + code + ") · จอ " + WiFi.localIP().toString()).c_str(),
              C_DOWN);
    http.end();
    // ponytail: พังติดกัน 10 รอบ (~5 นาที) = รีบูตเอง แทนที่จะต้องถอดสายเสียบใหม่
    // ถ้ายังพังหลังรีบูต แปลว่าไม่ใช่อาการค้าง — ดูเลข IP บนจอว่าอยู่วงเดียวกับ backend ไหม
    if (++failStreak >= 10) {
      Serial.println("http พัง 10 รอบติด · รีสตาร์ตเอง");
      ESP.restart();
    }
    return false;
  }
  failStreak = 0;

  // parse จาก stream ตรง ๆ — กอง String ทั้งก้อนต้องขอ heap ต่อเนื่อง ~16KB
  // ซึ่งพังเมื่อ heap แตกเป็นเสี่ยง (ว่าง 105KB แต่ก้อนใหญ่สุดเหลือ 32KB)
  // ใช้ได้เพราะ backend ส่ง content-length แล้ว ไม่ใช่ chunked (เคยได้ InvalidInput เพราะเหตุนี้)
  JsonDocument doc;
  DeserializationError err = deserializeJson(doc, http.getStream());
  int len = http.getSize();
  http.end();
  if (err) {
    Serial.printf("json failed: %s (payload %d bytes · ก้อนใหญ่สุด %u)\n", err.c_str(), len,
                  (unsigned)heap_caps_get_largest_free_block(MALLOC_CAP_8BIT));
    setStatus("อ่านข้อมูลไม่ได้", 0xF87171);
    return false;
  }

  // ยังไม่ได้เวลาจาก NTP (บูตตอนเน็ตยังไม่พร้อม รอแค่ 5 วิ) = นาฬิกาว่าง + ไม่หรี่จอตอนกลางคืน (เจอ 22 ธ.ค.)
  // → ใช้เวลาจากหลังบ้านแทน (updatedAt เป็น UTC) · NTP ได้เมื่อไหร่ก็ทับเอง
  if (time(nullptr) < 1000000000) {
    int Y, M, D, h, m, sec;
    if (sscanf(doc["updatedAt"] | "", "%d-%d-%dT%d:%d:%d", &Y, &M, &D, &h, &m, &sec) == 6) {
      struct tm t = {};
      t.tm_year = Y - 1900; t.tm_mon = M - 1; t.tm_mday = D; t.tm_hour = h; t.tm_min = m; t.tm_sec = sec;
      // mktime คิดตาม TZ ปัจจุบัน (ICT-7) — ลบ 7 ชม.ไม่ได้ เพราะค่านี้เป็น UTC → บวก 7 ชม. คืน
      struct timeval tv = { mktime(&t) + 7 * 3600, 0 };
      settimeofday(&tv, nullptr);
      Serial.printf("ntp ไม่ได้ · ตั้งเวลาจากหลังบ้าน %s\n", (const char*)(doc["updatedAt"] | ""));
    }
  }

  // ค่าคุมตัวจอมาจากหลังบ้าน — ปรับรอบรีเฟรช/ความสว่างได้โดยไม่ต้อง flash ใหม่
  JsonObject dev = doc["device"];
  if (dev) {
    uint32_t sec = dev["refreshSeconds"] | 300;
    kRefreshMs = constrain(sec, 60UL, 3600UL) * 1000UL;
    JsonObject disp = dev["display"];
    if (disp) {
      briDay = constrain((int)(disp["brightnessDay"] | 255), 10, 255);
      briNight = constrain((int)(disp["brightnessNight"] | 40), 0, 255);
      const char* ns = disp["nightStart"] | "22:00";
      const char* ne = disp["nightEnd"] | "06:30";
      nightStartMin = atoi(ns) * 60 + atoi(ns + 3);
      nightEndMin = atoi(ne) * 60 + atoi(ne + 3);
    }
    JsonObject fc = dev["focus"];
    if (fc) {
      auto hhmm = [](const char* s) { return atoi(s) * 60 + atoi(s + 3); };
      cfgWorkMin = constrain((int)(fc["workMin"] | cfgWorkMin), 1, 180);
      cfgBreakMin = constrain((int)(fc["breakMin"] | cfgBreakMin), 1, 60);
      cfgWaterEvery = constrain((int)(fc["waterEveryMin"] | cfgWaterEvery), 5, 240);
      cfgWaterFrom = hhmm(fc["waterFrom"] | "09:00");
      cfgWaterTo = hhmm(fc["waterTo"] | "18:00");
      cfgLunch = hhmm(fc["lunch"] | "12:00");
      cfgOffWork = hhmm(fc["offWork"] | "18:00");
      // นาฬิกาที่ยังไม่ได้เริ่ม/ไม่ได้ค้างไว้ ต้องรับความยาวใหม่ทันที ไม่ต้องรอรอบหน้า
      if (!pomoRun && !pomoBreak) pomoLeftMs = (uint32_t)cfgWorkMin * 60000UL;
    }
  }

  lv_obj_clean(cardList);
  pomoCardVal = remindCardVal = nullptr;  // ป้ายเก่าถูกลบไปแล้ว — ห้ามให้ tick แตะต่อ
  claudeCardVal = claudeCardDetail = nullptr;
  calCountdown = nullptr;
  remindHintShown = false;                // การ์ดใหม่ซ่อนคำใบ้ไว้ ต้องให้ tick วาดใหม่ได้
  if (vizBox) { lv_obj_delete(vizBox); vizBox = nullptr; }
  int n = 0;
  cardCount = 0;
  logoUsed = 0;
  bool localAdded = false;
  for (JsonObject c : doc["cards"].as<JsonArray>()) {
    const char* type = c["type"] | "";
    const char* value = c["value"] | "-";
    const char* detail = c["detail"] | "";

    // การ์ดนาฬิกาข้าม — หัวจอใช้เวลาจาก NTP ในเครื่องแทน แม่นกว่าและไม่ต้องรอ fetch
    if (!strcmp(type, "clock")) continue;

    // ยกอากาศกับจันทรคติขึ้นแถบบน — เป็นข้อมูลที่มองแวบเดียวต้องเห็น
    if (!strcmp(type, "weather")) {
      setThaiTextFit(heroWeather, value, &thai36, 290);  // 290 = ที่ว่างขวาของนาฬิกา
    } else if (!strcmp(type, "lunar")) {
      setThaiText(heroLunar, value);
    }

    if (cardCount >= kMaxCards) break;

    CardViz& viz = cardViz[cardCount];
    viz = CardViz{};
    JsonObject extra = c["extra"];

    // viz มาตรฐานจาก backend — ทุกการ์ดมีอย่างใดอย่างหนึ่งเสมอ
    JsonObject vz = c["viz"];
    if (vz) {
      const char* kind = vz["kind"] | "";
      if (!strcmp(kind, "spark")) {
        for (float pt : vz["points"].as<JsonArray>()) {
          if (viz.sparkN >= 24) break;
          viz.spark[viz.sparkN++] = pt;
        }
      } else if (!strcmp(kind, "gauge")) {
        viz.isGauge = true;
        viz.gaugeVal = vz["value"] | 0.0f;
        viz.gaugeMax = vz["max"] | 1.0f;
        strncpy(viz.gaugeUnit, vz["unit"] | "", sizeof(viz.gaugeUnit) - 1);
      }
    }

    if (!strcmp(type, "token") && extra["usage"][0]) {
      JsonObject sess = extra["quota"]["session"];
      if (sess) {
        viz.quotaPct = sess["pct"] | 0.0f;
        viz.quotaMinutes = sess["minutesLeft"] | 0;
        viz.quotaWeekPct = extra["quota"]["week"]["pct"] | -1.0f;
        viz.quotaWeekMinutes = extra["quota"]["week"]["minutesLeft"] | 0;
        gQuotaWorst = viz.quotaWeekPct > viz.quotaPct ? viz.quotaWeekPct : viz.quotaPct;
      }
      JsonObject u = extra["usage"][0];
      const char* names[] = {"ส่งเข้า", "ตอบกลับ", "อ่านแคช", "เขียนแคช"};
      const char* keys[] = {"input", "output", "cacheRead", "cacheWrite"};
      for (int i = 0; i < 4; i++) {
        viz.v[i] = u[keys[i]] | 0.0f;
        strncpy(viz.lbl[i], names[i], sizeof(viz.lbl[i]) - 1);
      }
      viz.n = 4;
      viz.kind = VIZ_TOKENS;
    } else if (!strcmp(type, "weather") && extra["hourly"]) {
      gWeather = WeatherViz{};
      for (JsonObject h : extra["hourly"].as<JsonArray>()) {
        if (viz.n >= 8) break;
        viz.v[viz.n] = h["v"] | 0.0f;
        gWeather.hourRain[viz.n] = h["p"] | 0;
        strncpy(gWeather.hourLbl[viz.n], h["t"] | "", sizeof(gWeather.hourLbl[0]) - 1);
        viz.n++;
      }
      gWeather.hourN = viz.n;
      JsonObject nw = extra["now"];
      gWeather.nowTemp = nw["temp"] | 0;
      gWeather.nowRain = nw["rain"] | 0;
      gWeather.nowHum = nw["humidity"] | 0;
      gWeather.nowWind = nw["wind"] | 0;
      gWeather.nowCode = nw["code"] | 0;
      strncpy(gWeather.nowCond, nw["condition"] | "", sizeof(gWeather.nowCond) - 1);
      for (JsonObject f : extra["forecast"].as<JsonArray>()) {
        if (gWeather.fcN >= 8) break;
        uint8_t k = gWeather.fcN;
        strncpy(gWeather.fcDay[k], f["d"] | "", sizeof(gWeather.fcDay[0]) - 1);
        gWeather.fcHi[k] = f["hi"] | 0;
        gWeather.fcLo[k] = f["lo"] | 0;
        gWeather.fcCode[k] = f["code"] | 0;
        gWeather.fcN++;
      }
      if (viz.n) viz.kind = VIZ_HOURLY;
    } else if (!strcmp(type, "claude")) {
      gClaude = ClaudeViz{};
      const char* st = extra["state"] | "none";
      gClaude.state = !strcmp(st, "busy")      ? CL_BUSY
                      : !strcmp(st, "waiting") ? CL_WAITING
                      : !strcmp(st, "idle")    ? CL_IDLE
                                               : CL_NONE;
      strncpy(gClaude.tool, extra["tool"] | "", sizeof(gClaude.tool) - 1);
      strncpy(gClaude.project, extra["project"] | "", sizeof(gClaude.project) - 1);
      gClaude.live = extra["live"] | 0;
      viz.kind = VIZ_CLAUDE;
      viz.sparkN = 0;  // มาสคอตกินที่ตรงกราฟย่อ จะวาดสองอย่างซ้อนกันไม่ได้
    } else if (!strcmp(type, "saju") && extra["saju"]) {
      JsonObject sj = extra["saju"];
      gSaju = SajuViz{};
      for (JsonObject b : sj["blocks"].as<JsonArray>()) {
        if (gSaju.n >= 12) break;
        gSaju.hr[gSaju.n] = b["h"] | 0;
        gSaju.lv[gSaju.n] = b["lv"] | 0;
        gSaju.n++;
      }
      gSaju.nowH = sj["nowH"] | 99;
      if (gSaju.n) viz.kind = VIZ_SAJU;
    } else if (!strcmp(type, "calendar") && extra["calendar"]) {
      JsonObject cal = extra["calendar"];
      gCal = CalMonth{};
      memset(gCal.sajuLv, -1, sizeof(gCal.sajuLv));
      gCal.y = cal["y"] | 0;
      gCal.m = cal["m"] | 0;
      gCal.today = cal["today"] | 0;
      for (int d : cal["buddhaDays"].as<JsonArray>()) {
        if (d >= 1 && d <= 31) gCal.buddhaMask |= 1UL << d;
      }
      for (JsonObject h : cal["holidays"].as<JsonArray>()) {
        if (gCal.holidayN >= 6) break;
        uint8_t k = gCal.holidayN;
        gCal.holidayDay[k] = h["d"] | 0;
        strncpy(gCal.holidayLbl[k], h["label"] | "", sizeof(gCal.holidayLbl[0]) - 1);
        gCal.holidayN++;
      }
      for (JsonObject ev : cal["events"].as<JsonArray>()) {
        if (gCal.evN >= 16) break;
        uint8_t k = gCal.evN;
        gCal.evDay[k] = ev["d"] | 0;
        gCal.evFeed[k] = ev["f"] | 0;
        strncpy(gCal.evTime[k], ev["time"] | "", sizeof(gCal.evTime[0]) - 1);
        strncpy(gCal.evLabel[k], ev["label"] | "", sizeof(gCal.evLabel[0]) - 1);
        gCal.evN++;
      }
      for (JsonObject sv : cal["saju"].as<JsonArray>()) {
        int d = sv["d"] | 0;
        if (d >= 1 && d <= 31) gCal.sajuLv[d] = sv["lv"] | -1;
      }
      JsonObject nx = cal["next"];
      if (nx) {
        gCal.nextAt = nx["at"] | 0UL;
        strncpy(gCal.nextTime, nx["time"] | "", sizeof(gCal.nextTime) - 1);
        strncpy(gCal.nextLabel, nx["label"] | "", sizeof(gCal.nextLabel) - 1);
      }
      int fi = 0;
      for (JsonObject f : cal["feeds"].as<JsonArray>()) {
        if (fi >= 4) break;
        gCal.feedColor[fi++] = strtoul(f["color"] | "4ADE80", nullptr, 16);
      }
      if (gCal.m) viz.kind = VIZ_CALENDAR;
    } else if (extra["stock"]) {
      JsonObject st = extra["stock"];
      strncpy(viz.ticker, st["ticker"] | "", sizeof(viz.ticker) - 1);
      viz.changePct = st["changePct"] | 0.0f;
      for (float close : st["closes"].as<JsonArray>()) {
        if (viz.n >= 24) break;
        viz.v[viz.n++] = close;
      }
      const char* b64 = st["logo"];
      if (b64 && logoUsed < kMaxLogos) {
        size_t written = 0;
        if (mbedtls_base64_decode(logoBuf[logoUsed], sizeof(logoBuf[0]), &written,
                                  (const unsigned char*)b64, strlen(b64)) == 0 &&
            written == sizeof(logoBuf[0])) {
          logoDsc[logoUsed] = lv_image_dsc_t{};
          logoDsc[logoUsed].header.magic = LV_IMAGE_HEADER_MAGIC;
          logoDsc[logoUsed].header.cf = LV_COLOR_FORMAT_RGB565;
          logoDsc[logoUsed].header.w = kLogoPx;
          logoDsc[logoUsed].header.h = kLogoPx;
          logoDsc[logoUsed].header.stride = kLogoPx * 2;
          logoDsc[logoUsed].data_size = written;
          logoDsc[logoUsed].data = logoBuf[logoUsed];
          viz.logoIdx = logoUsed++;
        }
      }
      if (extra["stocks"]) {  // มีเฉพาะการ์ด Market Focus — การ์ดหุ้นอื่นเลื่อนไม่ได้
        gMarket = MarketViz{};
        for (JsonObject one : extra["stocks"].as<JsonArray>()) {
          if (gMarket.n >= 6) break;
          strncpy(gMarket.tickers[gMarket.n], one["ticker"] | "", sizeof(gMarket.tickers[0]) - 1);
          if (!strcmp(gMarket.tickers[gMarket.n], viz.ticker)) gMarket.cur = gMarket.n;
          gMarket.n++;
        }
        viz.isMarket = true;
      }
      if (viz.n) viz.kind = VIZ_PRICE;
    } else if (!strcmp(type, "astro")) {
      // คะแนนดวงอยู่ท้าย value เช่น "ตั้งรับ · 15/100"
      const char* slash = strstr(value, "/100");
      if (slash) {
        const char* p2 = slash;
        while (p2 > value && isdigit((unsigned char)*(p2 - 1))) p2--;
        viz.v[0] = atof(p2);
        viz.n = 1;
        viz.kind = VIZ_SCORE;
      }
    }

    addCard(c["title"] | "", value, detail, c["tone"] | "neutral", cardCount);
    // การ์ด Claude เปลี่ยนสถานะเป็นวินาที — จำป้ายไว้ให้รอบดึงสั้นเขียนทับได้ ไม่ต้องรอ 5 นาที
    if (viz.kind == VIZ_CLAUDE) {
      lv_obj_t* card = lv_obj_get_child(cardList, lv_obj_get_child_count(cardList) - 1);
      claudeCardVal = lv_obj_get_child(card, 1);
      claudeCardDetail = lv_obj_get_child(card, 2);
    }
    cardCount++;
    n++;
    if (!localAdded && n >= kLocalAfter) { addLocalCards(); localAdded = true; }
  }

  if (!localAdded) addLocalCards();  // หลังบ้านส่งมาไม่ถึง 2 ใบก็ยังต้องมีสองใบนี้

  setStatus("ok", C_UP);
  lv_obj_set_style_text_color(headDetail, lv_color_hex(C_MUTED), 0);  // คืนสีบรรทัดวันที่
  Serial.printf("rendered %d cards (payload %u bytes)\n", n, (unsigned)doc.size());
  return true;
}

void setup() {
  Serial.begin(115200);
  delay(300);
  Serial.printf("\n=== TanPlanet Smart Astro Calendar (build %s %s) ===\n", __DATE__, __TIME__);

  // backlight ผ่าน PWM เพื่อหรี่จอกลางคืนได้ (channel 1 — 0 กันไว้ให้ buzzer)
  tft.init();
  // ต้องผูก PWM หลัง tft.init() — init ทำ pinMode(TFT_BL)+HIGH ซึ่งถอดขาออกจาก LEDC
  // (เดิมผูกก่อน → ledcWrite ไม่มีผล จอสว่างเต็มตลอด ไม่หรี่ตอนกลางคืน · เจอ 22 ธ.ค.)
  ledcSetup(1, 5000, 8);
  ledcAttachPin(TFT_BL, 1);
  ledcWrite(1, kBacklightDay);
  tft.setRotation(1);
  tft.fillScreen(TFT_BLACK);

  lv_init();
  ct_mascot_init();  // คำนวณกรอบของแต่ละท่าไว้ล่วงหน้า — ต้องเรียกก่อนวาดมาสคอตครั้งแรก
  lv_tick_set_cb([]() -> uint32_t { return millis(); });
  lv_display_t* disp = lv_display_create(480, 320);
  lv_display_set_flush_cb(disp, flushCb);
  lv_display_set_buffers(disp, drawBuf, nullptr, sizeof(drawBuf), LV_DISPLAY_RENDER_MODE_PARTIAL);

  touch.begin(tft.getSPIinstance());
  touch.setRotation(1);
  loadTouchCal();
  lv_indev_t* indev = lv_indev_create();
  lv_indev_set_type(indev, LV_INDEV_TYPE_POINTER);
  lv_indev_set_read_cb(indev, touchRead);

  lv_obj_t* scr = lv_screen_active();
  lv_obj_set_style_bg_color(scr, lv_color_hex(C_BG), 0);
  lv_obj_set_style_pad_all(scr, 0, 0);
  lv_obj_clear_flag(scr, LV_OBJ_FLAG_SCROLLABLE);

  // แถบบน: เวลาใหญ่อ่านได้จากอีกฝั่งห้อง + วันที่ไทย + สภาพอากาศย่อ
  lv_obj_t* hero = lv_obj_create(scr);
  lv_obj_set_size(hero, 480, 92);
  lv_obj_align(hero, LV_ALIGN_TOP_MID, 0, 0);
  lv_obj_set_style_bg_color(hero, lv_color_hex(C_HERO), 0);
  lv_obj_set_style_border_width(hero, 0, 0);
  lv_obj_set_style_radius(hero, 0, 0);
  lv_obj_set_style_pad_all(hero, 0, 0);
  lv_obj_clear_flag(hero, LV_OBJ_FLAG_SCROLLABLE);

  headValue = lv_label_create(hero);
  lv_obj_set_style_text_font(headValue, &clock48, 0);
  lv_obj_set_style_text_color(headValue, lv_color_hex(C_TEXT), 0);
  lv_label_set_text(headValue, "");
  lv_obj_align(headValue, LV_ALIGN_TOP_LEFT, 20, 8);

  // ตัวบอกว่ากำลังทำงาน = เส้นบางวิ่งที่ขอบบนสุดของจอ อยู่นอกพื้นที่เนื้อหาทั้งหมด
  // ทับอะไรไม่ได้ และไม่ใช้ฟอนต์จึงไม่มีทางกลายเป็นกล่องว่างเหมือนแบบเดิม
  busyRing = lv_obj_create(scr);
  lv_obj_set_size(busyRing, 130, 3);
  lv_obj_set_pos(busyRing, 0, 0);
  lv_obj_set_style_bg_color(busyRing, lv_color_hex(C_WARN), 0);
  lv_obj_set_style_bg_opa(busyRing, LV_OPA_COVER, 0);
  lv_obj_set_style_border_width(busyRing, 0, 0);
  lv_obj_set_style_radius(busyRing, 0, 0);
  lv_obj_remove_flag(busyRing, LV_OBJ_FLAG_SCROLLABLE);
  lv_obj_add_flag(busyRing, LV_OBJ_FLAG_HIDDEN);

  headDetail = lv_label_create(hero);
  lv_obj_set_style_text_font(headDetail, &thai18, 0);
  lv_obj_set_style_text_color(headDetail, lv_color_hex(C_MUTED), 0);
  setThaiText(headDetail, "กำลังเริ่มระบบ");
  lv_obj_align(headDetail, LV_ALIGN_BOTTOM_LEFT, 20, -8);

  heroLunar = lv_label_create(hero);
  lv_obj_set_style_text_font(heroLunar, &thai18, 0);
  lv_obj_set_style_text_color(heroLunar, lv_color_hex(C_WARN), 0);
  lv_label_set_text(heroLunar, "");
  lv_obj_align(heroLunar, LV_ALIGN_BOTTOM_RIGHT, -18, -8);

  heroWeather = lv_label_create(hero);
  lv_obj_set_style_text_font(heroWeather, &thai36, 0);
  lv_obj_set_style_text_color(heroWeather, lv_color_hex(C_TEXT), 0);
  lv_label_set_text(heroWeather, "");
  lv_obj_align(heroWeather, LV_ALIGN_TOP_RIGHT, -18, 10);

  // กดค้างที่นาฬิกาเพื่อคาลิเบรตทัช — ไม่ต้องมีปุ่มกินพื้นที่
  lv_obj_add_flag(headValue, LV_OBJ_FLAG_CLICKABLE);
  lv_obj_set_ext_click_area(headValue, 16);
  lv_obj_add_event_cb(headValue, [](lv_event_t*) {
    calibrateTouch();
    lv_obj_invalidate(lv_screen_active());
  }, LV_EVENT_LONG_PRESSED, nullptr);

  // 2 คอลัมน์ — เห็น 4 การ์ดต่อหน้า แทนที่จะเลื่อนดูทีละใบ
  cardList = lv_obj_create(scr);
  lv_obj_set_size(cardList, 408, 216);
  lv_obj_align(cardList, LV_ALIGN_TOP_LEFT, 10, 96);
  lv_obj_set_style_bg_opa(cardList, LV_OPA_TRANSP, 0);
  lv_obj_set_style_border_width(cardList, 0, 0);
  lv_obj_set_style_pad_all(cardList, 0, 0);
  lv_obj_set_style_pad_row(cardList, 8, 0);
  lv_obj_set_style_pad_column(cardList, 8, 0);
  lv_obj_set_flex_flow(cardList, LV_FLEX_FLOW_ROW_WRAP);
  lv_obj_set_scrollbar_mode(cardList, LV_SCROLLBAR_MODE_OFF);  // แถบขาวบางแทรกระหว่างการ์ดกับปุ่ม

  // ปุ่มเลื่อนขึ้น-ลง — resistive touch ลากไม่ลื่น กดปุ่มแม่นกว่า
  // ponytail: ใช้ LV_SYMBOL ของ montserrat ในตัว ไม่ต้องเพิ่ม glyph ลูกศรในฟอนต์ไทย
  struct ScrollBtn { const char* icon; int dy; lv_align_t align; int y; };
  const ScrollBtn scrollBtns[] = {
    {LV_SYMBOL_UP, -(kCardH + 8), LV_ALIGN_TOP_RIGHT, 96},
    {LV_SYMBOL_DOWN, kCardH + 8, LV_ALIGN_TOP_RIGHT, 208},
  };
  for (const ScrollBtn& b : scrollBtns) {
    lv_obj_t* btn = lv_button_create(scr);
    lv_obj_set_size(btn, 52, 104);  // touch target ใหญ่กว่า 44px — resistive ต้องกดแรง
    lv_obj_align(btn, b.align, -8, b.y);
    lv_obj_set_style_bg_color(btn, lv_color_hex(C_CARD), 0);
    lv_obj_set_style_radius(btn, 12, 0);
    lv_obj_set_ext_click_area(btn, 8);
    lv_obj_set_user_data(btn, (void*)(intptr_t)b.dy);
    lv_obj_add_event_cb(btn, [](lv_event_t* e) {
      int dy = (int)(intptr_t)lv_obj_get_user_data((lv_obj_t*)lv_event_get_current_target(e));
      lv_obj_scroll_by(cardList, 0, -dy, LV_ANIM_ON);
    }, LV_EVENT_CLICKED, nullptr);

    lv_obj_t* icon = lv_label_create(btn);
    lv_label_set_text(icon, b.icon);
    lv_obj_set_style_text_color(icon, lv_color_hex(0xB9C4E6), 0);
    lv_obj_center(icon);
  }

  // ปฏิทินสร้างก่อน detail เพื่อให้ detail ซ้อนทับได้ — ปิด detail แล้วกลับมาเห็นเดือนเดิม
  monthView = makeFullView(scr, &monthBody);
  detailView = makeFullView(scr, &detailBody);

  // ส่วนหัวติดบนเสมอ — เดิม value ใหญ่ดันหัวข้อจนล้นออกนอกจอ
  detailTitle = lv_label_create(detailBody);
  lv_obj_set_style_text_font(detailTitle, &thai18, 0);
  lv_obj_set_style_text_color(detailTitle, lv_color_hex(C_MUTED), 0);

  detailValue = lv_label_create(detailBody);
  lv_obj_set_style_text_font(detailValue, &thai36, 0);
  lv_obj_set_style_text_color(detailValue, lv_color_hex(C_TEXT), 0);
  lv_obj_set_width(detailValue, kGraphW);
  lv_label_set_long_mode(detailValue, LV_LABEL_LONG_WRAP);

  detailText = lv_label_create(detailBody);
  lv_obj_set_style_text_font(detailText, &thai18, 0);
  lv_obj_set_style_text_color(detailText, lv_color_hex(0xB9C4E6), 0);
  lv_obj_set_width(detailText, kGraphW);
  lv_label_set_long_mode(detailText, LV_LABEL_LONG_WRAP);  // ยาวแค่ไหนก็เลื่อนอ่านได้

  lv_timer_create(updateClock, 1000, nullptr);
  // ponytail: 45 วิ เผื่อ fetch เคสแย่สุด (connect 5 + handshake 15 + read 8 + mDNS 3) — ค้างเกินนี้ค่อยรีบูต
  esp_task_wdt_init(45, true);
  esp_task_wdt_add(nullptr);
  lv_refr_now(disp);

  // captive portal: ถ้ายังไม่เคยตั้ง Wi-Fi จะเปิด AP "TanPlanet_Config" ให้ตั้งจากมือถือ
  WiFiManager wm;
  // ponytail: ไม่ตั้ง timeout — เป็นจอตั้งโต๊ะ ให้ portal ค้างรอจนกว่าจะตั้งเสร็จ
  wm.setConfigPortalTimeout(0);
  setStatus("รอตั้ง Wi-Fi", 0xFBBF24);
  // ponytail: ห้ามยัดไทยลง headValue — ฟอนต์นาฬิกามีแค่ตัวเลขกับโคลอน ที่เหลือออกมาเป็นกล่องว่าง
  setThaiText(headDetail,
              "มือถือ → ต่อ Wi-Fi ชื่อ TanPlanet_Config\n"
              "ถ้าไม่เด้งหน้าตั้งค่า เปิด 192.168.4.1\n"
              "เลือก Wi-Fi บ้าน (2.4GHz เท่านั้น)");
  lv_refr_now(disp);
  if (!wm.autoConnect("TanPlanet_Config")) {
    setStatus("ตั้ง Wi-Fi ไม่สำเร็จ", 0xF87171);
    Serial.println("wifi portal failed");
  } else {
    Serial.printf("wifi ok: %s\n", WiFi.localIP().toString().c_str());
    // จอตั้งไกลเราเตอร์: ping 74–1025 ms (21 ธ.ค.) — โหมดประหยัดไฟของ Wi-Fi หน่วงทุกแพ็กเก็ต TLS เลยหลุด
    WiFi.setSleep(false);
    WiFi.setAutoReconnect(true);
    MDNS.begin("live-arduino");  // ต้อง begin ก่อน queryHost ถึงจะถาม .local ได้
    // ICT-7 = UTC+7 ไม่มี DST — ตั้งผ่าน TZ string ให้ localtime_r คำนวณให้เอง
    configTzTime("ICT-7", "pool.ntp.org", "time.google.com");
    for (int i = 0; i < 20 && time(nullptr) < 1000000000; i++) delay(250);
    time_t nowSec = time(nullptr);
    Serial.printf("ntp: %s", nowSec > 1000000000 ? ctime(&nowSec) : "ไม่ได้เวลา\n");
    setStatus("กำลังดึงข้อมูล...", 0xFBBF24);
    lv_refr_now(disp);
    if (!fetchAndRender()) lastFetch = millis() - kRefreshMs + kRetryMs;
    else lastFetch = millis();
  }
}

void loop() {
  esp_task_wdt_reset();
  lv_timer_handler();
  delay(2);

  // heartbeat: ถ้าจอค้างแล้วบรรทัดนี้ยังมา = loop ยังหมุน ปัญหาอยู่ที่ LVGL/จอ
  // ถ้าหายไปด้วย = ค้างใน blocking call (HTTP/SPI) หรือ heap หมด
  static uint32_t beat = 0;
  if (millis() - beat > 20000) {
    beat = millis();
    Serial.printf("[%lus] heap %u · ก้อนใหญ่สุด %u\n", millis() / 1000,
                  (unsigned)ESP.getFreeHeap(),
                  (unsigned)heap_caps_get_largest_free_block(MALLOC_CAP_8BIT));
  }

  // ponytail: เปิดหน้า detail ค้างอยู่ = พักการรีเฟรช เพราะ fetchAndRender ลบกล่องกราฟทิ้ง
  // (กราฟผูกกับ cardViz[] ที่ถูกสร้างใหม่ทั้งชุด) — ปิดหน้าเมื่อไหร่ค่อยดึงรอบที่ค้างไว้ทันที
  bool detailOpen = !lv_obj_has_flag(detailView, LV_OBJ_FLAG_HIDDEN);
  if (!detailOpen && millis() - lastFetch > kRefreshMs) {
    lastFetch = fetchAndRender() ? millis() : millis() - kRefreshMs + kRetryMs;
    return;
  }

  // การ์ด Claude ดึงถี่แยกต่างหาก — สถานะ "รอคำตอบ" ต้องเด้งใน 10 วิ ไม่ใช่ 5 นาที
  static uint32_t lastClaude = 0;
  if (!detailOpen && millis() - lastClaude > 10000) {
    lastClaude = millis();
    fetchClaudeNow();
  }
}
