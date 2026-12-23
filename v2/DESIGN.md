# Exec Meeting Scheduler V.2 — เอกสารออกแบบ (Google Apps Script)

> สถานะ: **ร่างรอตรวจ** — ยังไม่เขียนโค้ด จนกว่าจะได้รับคำยืนยันจากเจ้าของระบบ
> เขียนครั้งแรก 2026-10-22 | **ปรับปรุง 2026-11-24** ตามข้อเท็จจริงใหม่ (ดูข้อ 0) | **ขอบเขต: ตัดสินแล้ว 2026-11-24 — บอทอยู่บน n8n ต่อ**
> อ้างอิงจาก export `Exec Meeting Scheduler V.1.json` (73 โหนด, 22 ต.ค. 15:12 — **ต้อง export ใหม่ก่อนเริ่มเขียนโค้ด** ดูข้อ 7 ขั้น 0) และ `index.html` ณ commit `ce95a5e`

---

## 0. สิ่งที่เปลี่ยนตั้งแต่ร่างแรก และขอบเขตที่ตัดสินแล้ว

### 0.1 ข้อเท็จจริงใหม่ (22 ต.ค. → 24 พ.ย.)

| เรื่อง | ผลต่อแบบนี้ |
|---|---|
| สคริปต์เตือน 1 ชม. เวอร์ชัน Apps Script **ถูกยกเลิก** (27 ต.ค.) เพราะ Discord ปฏิเสธคำขอจาก Apps Script (HTTP 403 code 40333 — Apps Script ตั้ง User-Agent ตามที่ Discord บังคับไม่ได้) ตัวเตือนกลับไปอยู่บน n8n และเปิดใช้งานอยู่ | **อะไรก็ตามที่ต้อง "ส่งข้อความ Discord" อยู่บน Apps Script ไม่ได้** — หลังบ้านการจอง V.2 ไม่เคยเรียก Discord เลย จึงไม่กระทบ แต่จำกัดว่าอะไรย้ายออกจาก n8n ได้บ้าง (ข้อ 0.2) |
| workflow อัปเดตสถานะ BookingLog (Active/Cancelled ทุก 3 ชม.) **ทำงานอยู่จริง** | V.2 ต้องเขียน BookingLog ให้ workflow นี้จับคู่ได้เหมือนเดิม (ข้อ 4) และเสนอให้ย้ายมา Apps Script ด้วย (ข้อ 9 คำถาม 3) |
| เว็บ (27 ต.ค.) **เลิกแสดง** "วันที่ใกล้เคียงที่ว่าง" — วันเต็ม/วันหยุดขึ้นข้อความธรรมดา | หลังบ้านยังต้องส่ง `nextAvailable` ต่อไป เพราะ **บอทยังใช้** (กฎ "นัดเร็วที่สุด" ในพรอมป์) |
| 23 พ.ย. บอทเงียบสนิท เพราะเครดิตเติมเงิน Gemini หมด (402 Payment Required) — เจ้าของระบบแจ้งว่าเติมเครดิตแล้วเมื่อ 24 พ.ย. | **V.2 ไม่เกี่ยวกับเรื่องนี้** — ดูหมายเหตุด้านล่าง |
| n8n มีขั้น **Publish** เพิ่ม (หัว workflow ขึ้น "Published") | ตอนแก้ URL ของ 6 tool node ต้องกด Publish ไม่ใช่แค่ Save (ข้อ 7 ขั้น 4) |

> **หมายเหตุเรื่องความคาดหวัง:** บอทน้องจูใช้ Gemini (คิดเงินแบบเติมเครดิต) เป็น "สมอง" และยังอยู่บน n8n ดังนั้น **บอทต้องมีเครดิต Gemini เสมอ** ไม่ว่าหลังบ้านจะอยู่ที่ไหน ถ้าเครดิตหมดอีก บอทจะเงียบอีก — สิ่งที่ V.2 ให้คือ **เว็บจองได้โดยไม่พึ่ง n8n เลย** และหลังบ้านไม่มีอาการ timeout/โหนดพังแบบ n8n

### 0.2 ขอบเขต (ตัดสินแล้ว 2026-11-24)

เจ้าของระบบตัดสินใจ: **"ไม่ย้ายระบบบอทแล้ว ให้บอทใช้อยู่ใน n8n เหมือนเดิม"** — เป็นข้อยุติ ไม่เสนอย้ายบอทอีก

ปัจจุบัน n8n ทำ 5 อย่าง หลัง V.2 จะเป็นดังนี้:

| # | งาน | หลัง V.2 | เหตุผล |
|---|---|---|---|
| 1 | หลังบ้านการจอง (webhook `exec-meeting`) | **ย้ายไป Apps Script** | คือเอกสารนี้ |
| 2 | อัปเดตสถานะ BookingLog ทุก 3 ชม. | ย้ายไป Apps Script ถ้าตอบตกลง (ข้อ 9 คำถาม 3) | ใช้แค่ปฏิทิน+ชีต ย้ายได้ |
| 3 | บอท Discord น้องจู (รับ DM + AI + ตอบ) | **อยู่ n8n ต่อ** — แก้แค่ URL ใน 6 tool node | ตัดสินแล้ว |
| 4 | เตือนนัดล่วงหน้า 1 ชม. ทาง DM | **อยู่ n8n ต่อ** ไม่แตะ | ต้องส่ง Discord ซึ่ง Apps Script ทำไม่ได้ |
| 5 | Broadcast ทักพนักงานใหม่ (กดเอง) | **อยู่ n8n ต่อ** ไม่แตะ | เหตุผลเดียวกัน |

ผล: เว็บไม่พึ่ง n8n อีกเลย, ส่วนที่ซับซ้อนที่สุด (40+ โหนดหลังบ้าน) ออกจาก n8n, ไม่มีค่าใช้จ่ายเพิ่ม, ย้อนกลับง่าย (เปลี่ยน URL กลับ)
ข้อจำกัดที่ยอมรับ: ถ้า n8n ล่ม บอทและตัวเตือนยังล่มตาม แต่จองผ่านเว็บได้ปกติ

ส่วนที่เหลือของเอกสารคือรายละเอียดของข้อ 1 (และข้อ 2 แบบย่อ)

---

## 1. เป้าหมาย

ย้าย **หลังบ้านการจอง** (ส่วนที่รับ webhook `exec-meeting` ใน n8n) ไปรันบน **Google Apps Script** เป็น V.2 โดย

- เว็บไซต์ (`index.html`) และบอท Discord (น้องจู บน n8n) **ไม่ต้องแก้ตรรกะใดๆ** — แค่เปลี่ยน URL ปลายทาง
- รับ `action` ชื่อเดิม 6 ตัว, payload รูปเดิม, ตอบ JSON รูปเดิม (ดูข้อ 3)
- หัวข้อ/รายละเอียด event ในปฏิทิน **เหมือน V.1 ทุกตัวอักษร** เพราะบอท, เว็บ, ตัวเตือน 1 ชม. (n8n) และตัวอัปเดตสถานะ ล้วนอ่านบรรทัด `ผู้ขอนัด:` / `หัวข้อ:` / `ผู้เข้าร่วม:` / `บริษัท/โปรเจค:` / `ผู้บริหารที่เข้าร่วม:` / `รหัสชุดนัดหมาย:`
- V.1 **ยังเปิดใช้งานต่อ** จนกว่า V.2 จะผ่านการทดสอบเทียบผล (parity test) — ไม่แตะต้อง/ไม่ปิด V.1 ในงานนี้

---

## 2. สถาปัตยกรรม

```
เว็บไซต์ (GitHub Pages) ──fetch POST──┐
                                      ├──► Apps Script Web App  doPost(e) ──► Google Calendar (3 ปฏิทิน)
บอทน้องจู (n8n, 6 tool node) ──POST──┘         │                          └► Google Sheet (BookingLog / AddressBook / Holidays)
                                                └── LockService กันจองชนกัน

ตัวเตือน 1 ชม. + broadcast (n8n) ── อ่านปฏิทินเอง ไม่ผ่านหลังบ้าน ── ไม่เปลี่ยน
```

- **โปรเจค Apps Script แบบ standalone** สร้างจาก script.google.com ชื่อ `Exec Meeting Scheduler V2`
- Deploy เป็น **Web app** → Execute as: **Me** → Who has access: **Anyone**
  ได้ URL รูป `https://script.google.com/macros/s/XXXX/exec` — นี่คือ URL ใหม่แทน `https://regionalteam.bifrostconnect.co.th/webhook/exec-meeting`
- บัญชีที่ deploy ต้อง **แก้ไขกิจกรรม** ในปฏิทินทั้ง 3 ใบได้ และแก้ไขชีต "Record Appointments Exec - Bot" ได้ (ข้อ 9 คำถาม 1) — event ที่สร้างจะมีบัญชีนี้เป็น "ผู้จัด" และคำเชิญทางอีเมลจะส่งในนามบัญชีนี้ ถ้าต้องการให้ผู้รับเห็นชื่อผู้ส่งเหมือนเดิม ต้องใช้บัญชีเดียวกับที่ต่อ credential Google Calendar ใน n8n
- ใช้ **Calendar advanced service (v3)** (เปิดในเมนู Services) เพราะต้องใช้ `freebusy.query`, `events.insert` พร้อม `sendUpdates=all`, `events.list`, `events.delete` ให้ตรงกับ V.1
- อ่าน/เขียนชีตด้วย `SpreadsheetApp.openById(SPREADSHEET_ID)` (ชีตใบเดิม)
- **ไม่มีค่าลับในโค้ด**: หลังบ้านไม่ใช้ token ใดๆ (สิทธิ์มาจากบัญชีที่ deploy) ID ปฏิทิน/ชีตไม่ใช่รหัสผ่าน แต่จะเก็บใน Script Properties แทนการ commit ลง git เพื่อความเรียบร้อย

### ไฟล์ในโฟลเดอร์ `v2/`

| ไฟล์ | หน้าที่ |
|---|---|
| `config.gs` | ค่าคงที่: `SLOT_STARTS`, `BLOCKED_TIMES`, ชื่อแท็บ, ข้อความ error; อ่าน ID ปฏิทิน/ชีตจาก Script Properties |
| `router.gs` | `doPost(e)` แยกงานตาม `action`, `doGet` ไว้เช็คว่าออนไลน์, ห่อทุก error เป็น JSON |
| `availability.gs` | `get_availability` (ย้ายจาก Build FreeBusy Request (Availability) + Compute Available Slots) |
| `booking.gs` | `book` (Book Guard + Check Conflict + Create Event + Rollback + Respond Booked) |
| `multi.gs` | `book_multi` (Expand Recurring Dates + Build Multi FreeBusy + Compute Multi + Create Event (Multi) + Aggregate) |
| `find_cancel.gs` | `find_meeting`, `cancel`, `cancel_batch` |
| `sheets.gs` | อ่าน AddressBook, อ่าน Holidays, append BookingLog, `setupSheets()` สร้างแท็บ Holidays ให้อัตโนมัติ |
| `util.gs` | วันที่/เวลาไทย, NFC normalize, แยกชื่อด้วย `/[,\s]+/`, สร้าง summary/description, ตรวจอีเมล |
| `status_sync.gs` | (ถ้าตอบตกลงข้อ 9 คำถาม 3) อัปเดตคอลัมน์ `Status` ทุก 3 ชม. แทน workflow n8n |
| `appsscript.json` | timezone Asia/Bangkok, เปิด Calendar v3, scopes |
| `README.md` | คู่มือติดตั้งทีละคลิก (ภาษาไทย) พร้อมจุดให้แคปหน้าจอยืนยัน |
| `test/parity.mjs` | สคริปต์ทดสอบจากเครื่องนี้ ยิงไปที่ URL V.2 (รันด้วย `node`) |

---

## 3. สัญญา (contract) ที่ต้องเหมือนเดิมทุกตัวอักษร

ตรวจซ้ำกับ `index.html` ปัจจุบัน (หลัง commit 27 ต.ค.) แล้ว — ทุก `callWebhook` ยังส่ง payload รูปเดิม

### 3.1 สิ่งที่รับ

| `action` | ใครเรียก | ฟิลด์ที่รับ |
|---|---|---|
| `get_availability` | เว็บ, `check_availability` | `date` (YYYY-MM-DD), `executives` |
| `book` | เว็บ (`source:'website'`), `book_meeting` (`source:'discord'`) | `date`, `start`, `executives`, `callerName`, `requesterEmail`, `topic`, `participants`, `company`, `inviteEmails` |
| `book_multi` | เว็บ (`source:'website'`), `book_multi_meeting` (ไม่ส่ง source) | `dates` (array หรือ string คั่นจุลภาค), `start`, `executives`, `callerName`, `requesterEmail`, `topic`, `participants`, `company`, `inviteEmails` |
| `find_meeting` | เว็บ, `find_my_meeting` | `date` (ว่างได้ → ค้น 120 วัน), `topic`, `callerName`, `requesterEmail` |
| `cancel` | เว็บ (`source:'website'`), `cancel_meeting` | `date`, `time`, `topic`, `callerName`, `requesterEmail` |
| `cancel_batch` | เว็บ (`batchId`), `cancel_batch_meeting` (`batchId`/`topic`) | `batchId`, `topic`, `callerName`, `requesterEmail` |

`executives` รับได้ทุกรูปที่ V.1 เคยรับ: array `['exe']`/`['exe','combo']`, string `'exe'`/`'combo'`/`'both'`/`'exe,combo'`
(V.2 จะแยกจุลภาคให้ **ทุก** action — V.1 ทำเฉพาะ `book_multi`; เป็นการแก้บั๊กที่บันทึกไว้ว่า `book` กับ `"exe,combo"` จองแค่ combo)

### 3.2 สิ่งที่ตอบ (JSON เสมอ)

| `action` | สำเร็จ | ไม่สำเร็จ | ฟิลด์ที่เว็บใช้จริง |
|---|---|---|---|
| `get_availability` | `{success:true, date, dayNameTh, executives, slots, allSlots, nextAvailable, isHoliday}` | `{success:false, error}` | `date`, `allSlots` (สำรอง `slots`), `isHoliday` — **ไม่ใช้ `nextAvailable` แล้ว แต่บอทยังใช้ จึงต้องส่งครบเหมือนเดิม** |
| `book` | `{success:true, message:'จองสำเร็จ', events:[{eventId, eventLink}], autoInvitedNames}` | ชนคิว: `{success:false, error:'ช่วงเวลานี้เพิ่งถูกจองไปแล้ว กรุณาเลือกเวลาใหม่', otherAvailableSlots}`; อื่นๆ: `{success:false, error}` | `success`, `error` |
| `book_multi` | `{success:true, batchId, totalRequested, booked, failed:[{date, reason}]}` | `{success:false, batchId, error, conflicts/failed, totalRequested, ...}` | `success`, `error`, `booked`, `failed`, `batchId` |
| `find_meeting` | `{success:true, matches:[{eventId, calendarId, summary, description, start, end, dayNameTh, batchId, calendarIds, eventIds}]}` | `{success:false, error}` | `matches[].start/end/summary/description` |
| `cancel` | `{success:true, message:'ยกเลิกนัดหมายเรียบร้อยแล้ว: <summary>'}` | `{success:false, error, matches}` | `success`, `error` |
| `cancel_batch` | `{success:true, message, batchId, deletedCount, deletedDates, deletedDatesDetail}` | `{success:false, error, batchId, batches?}` | `success`, `error`, `message`, `deletedCount` |

ข้อความ error ภาษาไทยทุกข้อความ **คัดลอกจากโค้ด V.1 ตรงตัว** เพราะพรอมป์ของบอทอ้างอิงถึง

**ข้อแตกต่างเดียวเรื่องรูปแบบ:** Apps Script ตอบ HTTP 200 เสมอ ดังนั้นกรณีที่ V.1 เคย "โหนดพัง" (throw → n8n ตอบ 500) V.2 จะตอบ `200 {success:false, error:'<ข้อความเดิม>'}` แทน
- เว็บ: จุดที่จอง/ค้นหา/ยกเลิกเช็ค `data.success === false` อยู่แล้ว ส่วนจุดเช็คเวลาว่าง (`get_availability`) เว็บกรองวัน จ.–อ. เองก่อนเรียก จึงแทบไม่เจอ error; จะเพิ่ม 1 บรรทัดใน `callWebhook` ให้ `get_availability` ที่ได้ `success:false` แสดงข้อความ error แทนตารางว่าง (รวมอยู่ในการแก้เว็บรอบเดียวกับเปลี่ยน URL)
- บอท: tool node ได้ JSON ที่มี `error` กลับไป → กฎข้อ 5 ในพรอมป์ ("แจ้ง error จริง ห้ามแต่งเอง") ยังทำงานเหมือนเดิม

---

## 4. กติกาธุรกิจ (ย้ายมาจาก V.1 ทุกข้อ)

| เรื่อง | กติกา |
|---|---|
| วันที่รับนัด | จันทร์–อังคาร เท่านั้น (`dow ∈ {1,2}` ตามเวลาไทย) |
| ช่วงเวลา | 8 ช่อง เริ่ม 12:00, 12:30, …, 15:30 ช่องละ 30 นาที |
| เวลาห้ามจองประจำ (`BLOCKED_TIMES`) | คุณเบียร์ (combo): จ 13:30–15:00, อ 13:30–14:30, พ 13:30–15:00, พฤ 13:00–14:00, ศ 13:30–14:30<br>คุณกฤช (exe): จ 14:00–15:00, อ 14:30–15:00, พ 14:00–15:00, พฤ 14:30–15:00, ศ 13:00–14:00 — เก็บใน `config.gs` ที่เดียว (V.1 มี 4 สำเนา) |
| วันหยุดพิเศษ | **ย้ายไปแท็บ `Holidays` ในชีต** (คอลัมน์ `Date` รูป YYYY-MM-DD) — `setupSheets()` สร้างแท็บและใส่ 8 วันเดิมของปี 2569 ให้อัตโนมัติ; **วันหยุดปี 2570 ยังไม่มีในระบบ** (รายการเดิมจบที่ 31 ธ.ค. 2569) เจ้าของระบบพิมพ์เพิ่มในแท็บนี้ได้เองโดยไม่ต้องแตะโค้ด |
| เลือกปฏิทิน | บริษัทตรง `/agenix|agx/i` → ลง **agenix** เสมอ (1 event แม้เลือกทั้งคู่); อื่นๆ: คนเดียว → ปฏิทินคนนั้น, ทั้งคู่ → 2 event ลง exe + combo |
| ปฏิทินที่ใช้เช็คว่าง | exe → [exe, agenix]; combo → [combo, agenix]; ทั้งคู่ → ทั้ง 3 ใบ |
| หัวข้อ event | `{company} : {topic} {ชื่อผู้บริหาร} {callerName} {ผู้เข้าร่วมคั่นช่องว่าง}` — ผู้เข้าร่วมตัดชื่อซ้ำกับผู้ขอ (เทียบหลัง NFC) และตัดอีเมลผู้ขอออก |
| รายละเอียด event | 5 บรรทัด (6 บรรทัดถ้าเป็นชุด: `รหัสชุดนัดหมาย: REC-…`) รูปแบบเดิมเป๊ะ รวมถึงความต่างเว็บ/Discord ของบรรทัด `ผู้เข้าร่วม:` |
| ผู้รับคำเชิญ (attendees) | `requesterEmail` + `inviteEmails` + auto-invite; กรองรูปแบบอีเมล, ตัดซ้ำ; ส่ง `sendUpdates=all` |
| Auto-invite จาก AddressBook | เฉพาะ `source !== 'website'`; อ่านแท็บ `AddressBook` คอลัมน์ `Nickname`/`Email` (อังกฤษตามหัวตารางจริง); ตรง 1 คน → เชิญ, 0 คน → เงียบ, >1 คน → error ข้อความเดิม |
| ค้นหา/ยกเลิก (สิทธิ์) | ชื่อหรืออีเมลผู้เรียกต้องปรากฏใน description (หลัง NFC) — ไม่จำกัดเฉพาะคนจอง |
| `find_meeting` | ไม่ระบุวัน → ค้น วันนี้ถึง +120 วัน; กรอง topic ด้วย STOP_WORDS ชุดเดิม; รวม 2 event (ทั้งคู่) เป็น 1 รายการด้วย key `start|summary` |
| `cancel` | ค้นแบบเดียวกับ find + กรอง `time`; เจอ 1 กลุ่ม → ลบทุก event ในกลุ่ม; 0 หรือ >1 → error ข้อความเดิมพร้อม `matches` |
| `cancel_batch` | ค้น −7 ถึง +366 วัน; เฉพาะ event ที่มี `รหัสชุดนัดหมาย`; `batchId` มาก่อน, ไม่มีก็ให้คะแนน topic ต้องมีผู้ชนะชัดเจน, ไม่งั้นตอบ `batches` ให้เลือก; `deletedDates` ยุบ 2 ปฏิทินเป็นวันเดียว |
| `book_multi` | สูงสุด 60 วัน, ตัดวันที่ผ่านแล้ว, แยกวันหยุดเป็น `failed` เหตุผล `เป็นวันหยุดพิเศษของบริษัท`, freebusy **แบ่งก้อน 30 วัน** (ขีดจำกัดของ Google ไม่เปลี่ยนแม้เรียกจาก Apps Script), `batchId = 'REC-' + Date.now().toString(36).toUpperCase()` |
| BookingLog | append **เฉพาะที่จองสำเร็จ** (เดี่ยว 1 แถว, ชุด 1 แถวต่อวันที่สำเร็จ) คอลัมน์เดิม 10 คอลัมน์ จับคู่ด้วย **ชื่อหัวคอลัมน์** ไม่ใช่ลำดับ; ถ้าเขียนชีตไม่สำเร็จ ไม่ทำให้การจองล้ม |
| BookingLog ↔ ตัวอัปเดตสถานะ | workflow สถานะจับคู่แถวกับ event ด้วย key `วันที่นัด เวลา|ชื่อผู้ขอนัด|หัวข้อ` ดังนั้น `วันที่นัด` ต้องอ่านกลับได้เป็น `YYYY-MM-DD` และ `เวลา` เป็น `HH:MM` **ตรงตัว** — V.2 จะเขียน 2 ช่องนี้เป็นข้อความล้วน (กันชีตแปลงเป็นวันที่/เวลาอัตโนมัติ) และตอน parity test จะเทียบกับแถวที่ V.1 เขียนไว้ว่าหน้าตาเหมือนกัน; คอลัมน์ `Status` ปล่อยว่างตอนสร้างแถวเหมือน V.1 |

---

## 5. กันจองชนกัน (concurrency) — เปลี่ยนวิธี

**V.1** ใช้ event ID แบบคำนวณจาก `ปฏิทิน|วันที่|เวลา` ให้ Google ปฏิเสธ 409 เอง → เจอปัญหา ID ซากของ event ที่ลบแล้ว (tombstone) จนต้องเพิ่ม 6 โหนด probe

**V.2** ไม่ port `makeSlotId` / probe ใดๆ ทั้งสิ้น ใช้ `LockService.getScriptLock()` แทน:

```
book / book_multi:
  lock.waitLock(60 วินาที)          ← ถ้ารอไม่ไหว ตอบ {success:false, error:'ระบบกำลังประมวลผลการจองอื่นอยู่ กรุณาลองใหม่อีกครั้ง'}
  try:
    freebusy.query (เช็คว่างล่าสุด)
    ถ้าชน → ตอบชนคิว + otherAvailableSlots
    events.insert ทีละ event (Google ออก ID ให้เอง)
  finally: lock.releaseLock()
```

- ผู้จองทุกคนเข้าคิวผ่าน lock ตัวเดียว ดังนั้น "เช็คว่าง → สร้าง" ไม่มีทางสลับกันได้ → **ไม่มี double-booking และไม่มี tombstone**
- ค่าใช้จ่าย: ถ้ามีคนจองชุดใหญ่ 60 วัน × 2 ปฏิทิน (≈ 1–2 นาที) คนอื่นที่กดจองพร้อมกันจะรอคิว ≤ 60 วิ — ยอมรับได้สำหรับทีมภายใน; การเช็คว่าง/ค้นหา/ยกเลิก **ไม่** ใช้ lock
- ช่วงรันคู่ขนาน: V.1 กับ V.2 ไม่รู้จัก lock ของกันและกัน ถ้ามีคนจองช่องเดียวกันผ่านสองระบบในวินาทีเดียวกันอาจชนได้ — โอกาสต่ำมาก และช่วงคู่ขนานจะสั้น (สลับเว็บและบอทในวันเดียวกัน)
- กรณี "ทั้งคู่" (2 event): ถ้า event ที่สองสร้างไม่สำเร็จ ลบ event แรกทิ้งแล้วตอบข้อความ rollback เดิม — ทำได้จริงใน Apps Script (V.1 สงสัยว่าลบไม่ได้จริง)

---

## 6. CORS และการเรียกจากเว็บ

Apps Script ไม่ตอบ preflight `OPTIONS` ดังนั้นเว็บต้องเรียกแบบ "simple request":

```js
// index.html — เปลี่ยน 2 จุด (+1 บรรทัดจัดการ error ตามข้อ 3.2)
const WEBHOOK_URL = 'https://script.google.com/macros/s/XXXX/exec';
...
headers: { 'Content-Type': 'text/plain;charset=utf-8' },   // เดิม application/json
```

- `doPost(e)` อ่าน `e.postData.contents` แล้ว `JSON.parse` เอง จึงรับได้ทั้ง `text/plain` (เว็บ) และ `application/json` (n8n tool node)
- Apps Script ตอบ POST ด้วย 302 ไป `script.googleusercontent.com` ก่อน — `fetch` ในเบราว์เซอร์ตาม redirect ให้อัตโนมัติ; ฝั่ง n8n tool node **ต้องยืนยันตอนทดสอบจริง** ว่าตาม redirect แล้วได้ JSON กลับ (ถ้าไม่ตาม จะเปิดตัวเลือก Follow Redirects ในโหนด)
- ตอบด้วย `ContentService.createTextOutput(JSON.stringify(...)).setMimeType(JSON)`

---

## 7. การรันคู่ขนานกับ V.1 และแผนทดสอบ

0. **Export V.1 ใหม่** ทับไฟล์ `Exec Meeting Scheduler V.1.json` (ไฟล์ปัจจุบันอายุ 1 เดือน) → ตรวจว่าโค้ดของ Code node ทั้ง 20 ตัวไม่เปลี่ยนจากที่ใช้ออกแบบ ก่อนเริ่มเขียนโค้ด
1. **Deploy V.2** ตาม README (สร้างโปรเจค → วางไฟล์ → เปิด Calendar API → ตั้ง Script Properties → รัน `setupSheets()` ครั้งเดียว → Deploy web app → คัดลอก URL)
2. **Parity test จากเครื่องนี้** ด้วย `node v2/test/parity.mjs <URL>` — ใช้ `callerName: "เทสระบบ"`, `company: "TEST"`, ไม่ใส่อีเมล, วันจันทร์/อังคารไกลๆ (ปลาย ธ.ค. 2569 – ม.ค. 2570) บนปฏิทินจริง แล้วยกเลิกทิ้งทุกครั้ง ครอบคลุม:
   - availability: วันหยุด (`isHoliday:true`, slots ว่าง, มี `nextAvailable`), วันพุธ (error ข้อความเดิม), เวลาห้ามจอง (`available:false` ถูกช่อง), `executives` ทุกรูปแบบ; เทียบผลกับ V.1 วันเดียวกันแบบ field ต่อ field
   - book: เว็บ vs Discord (บรรทัด `ผู้เข้าร่วม:` ต่างกัน), ทั้งคู่ (2 event), Agenix (1 event ลง agenix), ชนคิว (`otherAvailableSlots`), ชื่อซ้ำในสมุดที่อยู่
   - race: ยิง `book` ช่องเดียวกัน 2 ครั้งพร้อมกัน → ต้องสำเร็จ 1 ชน 1; ยิง 10 ช่องต่างกันพร้อมกัน → สำเร็จหมด; จอง → ยกเลิก → จองช่องเดิมซ้ำ 3 รอบ (พิสูจน์ว่าไม่มีปัญหา tombstone)
   - book_multi: ผสมวันว่าง/วันชน/วันหยุด/วันพุธ, ช่วงยาว >100 วัน (เช็ค chunking), ทั้งคู่
   - find/cancel/cancel_batch: ค้นด้วยชื่อ, ด้วยอีเมล, ด้วย topic ที่มีคำฟุ่มเฟือย; cancel หัวข้อซ้ำวันเดียวกันแยกด้วย `time`; cancel_batch 2 ชุด → ต้องปฏิเสธพร้อม `batches`; ระบุ `batchId` → ลบเฉพาะชุดนั้น; คนอื่นยกเลิกของเราไม่ได้
   - reschedule แบบเว็บ: book ใหม่ → cancel เก่า, book_multi ใหม่ → cancel_batch เก่า
   - สุดท้ายเช็คว่า BookingLog มีแถวเพิ่มตรงจำนวนที่สำเร็จ หน้าตาเหมือนแถวของ V.1 และปฏิทินไม่มี event ทดสอบค้าง
3. **สลับเว็บ**: แก้ `WEBHOOK_URL` + `Content-Type` ใน `index.html`, syntax-check, commit/push master → ทดสอบจองจริงบนเว็บ 1 ครั้งแล้วยกเลิก
4. **สลับบอท** (ยืนยันก่อนว่าบอทตอบ DM ปกติบน V.1 หลังเติมเครดิต Gemini): แก้ช่อง URL ใน 6 tool node (`check_availability`, `book_meeting`, `book_multi_meeting`, `find_my_meeting`, `cancel_meeting`, `cancel_batch_meeting`) เป็น URL V.2 — แค่ช่อง URL ไม่แตะ body — กด **Save แล้ว Publish** → export กลับมาให้ตรวจ → ทัก DM น้องจูทดสอบครบ 6 เครื่องมือ
5. V.1 (ส่วนหลังบ้านใน workflow เดิม) ปล่อยไว้เฉยๆ อย่างน้อย 1–2 สัปดาห์จนมั่นใจ การลบโหนดหลังบ้านออกจาก n8n **อยู่นอกขอบเขตงานนี้**

ลำดับ 3 กับ 4 แยกกันได้: สลับเว็บไปก่อน บอทค่อยสลับทีหลังก็ได้ — ระหว่างนั้นเว็บใช้ V.2 บอทใช้ V.1 บนปฏิทินชุดเดียวกัน ทำงานร่วมกันได้

---

## 8. สิ่งที่ตั้งใจให้ต่างจาก V.1 (เพื่อให้ทราบและตัดสินใจ)

| # | เรื่อง | V.1 | V.2 | ผลต่อผู้ใช้ |
|---|---|---|---|---|
| 1 | event ID | คำนวณเอง + probe ซาก | ให้ Google ออก, ใช้ lock | หายปัญหาช่องที่เคยยกเลิกจองซ้ำไม่ได้ |
| 2 | error จาก validation | HTTP 500 | HTTP 200 `{success:false,error}` | เว็บ/บอทเห็นข้อความไทยจริง |
| 3 | วันหยุด | ฮาร์ดโค้ด 4 สำเนา | แท็บ `Holidays` ในชีต | เพิ่มวันหยุดปีหน้าเองได้ |
| 4 | `executives:"exe,combo"` กับ `book`/`get_availability` | จองแค่ combo (บั๊ก) | แยกจุลภาคถูกต้อง | — |
| 5 | AddressBook อ่านไม่ได้ (ชีตล่ม/แท็บหาย) | ทุก action พัง | เฉพาะ auto-invite ข้าม ส่วนอื่นทำงานต่อ | ทนทานขึ้น |
| 6 | timeout | Cloudflare 524 ที่ 100 วิ | Apps Script 6 นาที/คำขอ | ชุดใหญ่ไม่ตาย |
| 7 | Rollback "ทั้งคู่" ครึ่งเดียว | น่าจะลบไม่ได้จริง | ลบได้จริง | — |
| 8 | ลบ event บางตัวไม่สำเร็จตอนยกเลิกชุด | หยุดกลางคัน รายงานว่าล้มเหลว | ลบต่อจนครบ แล้วรายงานวันที่ลบได้/ไม่ได้ | — |

**ไม่ทำในรอบนี้ (เสนอเป็นงานต่อ):** ส่งอีเมลแจ้งยกเลิกให้ผู้ได้รับเชิญ (V.1 ไม่ส่ง), ย้าย `BLOCKED_TIMES` ลงชีต, ลบโหนดหลังบ้านออกจาก n8n

---

## 9. คำถามที่ต้องการคำตอบก่อนเขียนโค้ด

(ขอบเขตตัดสินแล้ว — ดูข้อ 0.2) เหลือ 5 ข้อ ถ้าไม่ตอบ จะใช้ค่าที่เป็น **ตัวหนา** ยกเว้นข้อ 1 ที่ต้องการคำตอบจริง

1. **บัญชี Google ที่จะ deploy**: ใช้บัญชีไหน — ต้องเป็นบัญชีที่ "แก้ไขกิจกรรม" ปฏิทินทั้ง 3 ใบได้และแก้ชีตได้ (แนะนำ: บัญชีเดียวกับที่ต่อ credential Google Calendar ใน n8n เพื่อให้ผู้จัด/ผู้ส่งคำเชิญเป็นชื่อเดิม) **ข้อนี้เดาแทนไม่ได้**
2. **วิธีวางโค้ด**: **คัดลอกไฟล์ทีละไฟล์วางใน Apps Script editor** (ประมาณ 9 ไฟล์ มีคู่มือทีละคลิก) หรือใช้ `clasp` (ต้องติดตั้งเครื่องมือและล็อกอินเพิ่ม แต่อัปเดตโค้ดครั้งถัดไปด้วยคำสั่งเดียว)
3. **ย้ายตัวอัปเดตสถานะ BookingLog มา Apps Script ด้วยไหม**: **ย้าย** (เขียนเป็น `status_sync.gs` ตั้ง trigger ทุก 3 ชม. ตรรกะเดิม แล้วปิด workflow ใน n8n หลังยืนยันผลตรงกัน) หรือปล่อยไว้บน n8n
4. **วันหยุดในชีต**: **แท็บใหม่ชื่อ `Holidays`** ให้ `setupSheets()` สร้างให้ — ตกลงไหม
5. **เวลารอ lock สูงสุด**: **60 วินาที** (ถ้าคนอื่นกำลังจองชุดใหญ่อยู่ จะรอไม่เกินนี้แล้วแจ้งให้ลองใหม่)
