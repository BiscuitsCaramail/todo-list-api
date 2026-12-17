# Todo List API — Express.js + MariaDB

![Node.js](https://img.shields.io/badge/Node.js-20%2B-339933?logo=node.js&logoColor=white)
![Express](https://img.shields.io/badge/Express-5.x-000000?logo=express&logoColor=white)
![MariaDB](https://img.shields.io/badge/MariaDB-10.4%2B-003545?logo=mariadb&logoColor=white)
![Tests](https://img.shields.io/badge/tests-48%20passed-brightgreen)
![Postman](https://img.shields.io/badge/Postman%20%2F%20Newman-76%20assertions%20passed-FF6C37?logo=postman&logoColor=white)

RESTful API Server สำหรับแอปพลิเคชัน **Todo List** พัฒนาด้วย **Express.js** (JavaScript / ES Modules) และเก็บข้อมูลจริงในฐานข้อมูล **MariaDB** (รองรับ MySQL 8+ ด้วย)

> Frontend repository: **[todo-list-frontend](https://github.com/BiscuitsCaramail/todo-list-frontend)**

---

## ฟีเจอร์ที่รองรับ

| ข้อกำหนด | การทำงาน |
|---|---|
| เพิ่มรายการ todo | `POST /api/v1/todos` — รองรับชื่อรายการ (สูงสุด 200 ตัวอักษร) และรายละเอียด (ไม่บังคับ, สูงสุด 1,000 ตัวอักษร) |
| ลบรายการ todo | `DELETE /api/v1/todos/:id` และ `DELETE /api/v1/todos/completed` (ลบที่เสร็จแล้วทั้งหมด) |
| ทำเครื่องหมายว่าเสร็จสิ้น | `PATCH /api/v1/todos/:id` ด้วย `{ "completed": true }` (ย้อนกลับเป็นยังไม่เสร็จได้) |
| CRUD ครบถ้วน | Create (`POST`), Read (`GET` list / `GET :id`), Update (`PATCH` บางส่วน / `PUT` แทนที่ทั้งรายการ), Delete (`DELETE`) |
| เก็บข้อมูลในฐานข้อมูล | MariaDB + `mysql2` connection pool, prepared statements ทุก query |
| ข้อมูลคงอยู่หลังรีเฟรช | ทุกการเปลี่ยนแปลงถูกบันทึกที่ฐานข้อมูลทันที; `GET /todos` คืนรายการล่าสุดเสมอ |
| Validation & Error handling | ตรวจสอบทุก payload, error envelope รูปแบบเดียวกันทั้ง API |
| Postman Tests | Collection + Environment พร้อม test scripts (30 requests / 76 assertions) และรายงานผลจาก Newman |

---

## Tech Stack

| ส่วน | เทคโนโลยี |
|---|---|
| Runtime | Node.js 20+ (ทดสอบกับ Node 24) |
| Web framework | Express 5 |
| Database | MariaDB 10.4+ / MySQL 8+ |
| DB driver | `mysql2/promise` (connection pool) |
| Middleware | `cors`, `dotenv`, built-in `express.json` |
| Automated tests | Vitest + Supertest (48 tests) |
| API tests | Postman Collection + Newman |

---

## สถาปัตยกรรม

```text
┌──────────────────────────────┐
│   React + TypeScript (Vite)  │  http://localhost:5173
│      todo-list-frontend      │
└──────────────┬───────────────┘
               │ HTTP REST (JSON)  /api/v1/*
               ▼
┌──────────────────────────────┐
│   Express.js API (port 3000) │
│  routes → controllers →      │
│  validators → services       │
└──────────────┬───────────────┘
               │ mysql2 pool (prepared statements)
               ▼
┌──────────────────────────────┐
│   MariaDB — database         │
│   todo_list · table: todos   │
└──────────────────────────────┘
```

**โครงสร้างโค้ด**

```text
backend/
├── db/
│   └── schema.sql                  # ตาราง todos (idempotent)
├── docs/
│   ├── postman-newman-output.txt   # ผลรัน Postman tests ด้วย Newman
│   └── postman-report.json         # รายงานผลแบบ JSON
├── postman/
│   ├── Todo-List-API.postman_collection.json
│   └── Todo-List-Local.postman_environment.json
├── scripts/
│   └── init-db.js                  # npm run db:init
├── src/
│   ├── app.js                      # สร้าง Express app (CORS, JSON, routes, error handler)
│   ├── server.js                   # entry point + graceful shutdown
│   ├── config.js                   # อ่านค่าจาก .env
│   ├── db.js                       # mysql2 connection pool
│   ├── db/init.js                  # สร้าง database + apply schema
│   ├── controllers/todo.controller.js
│   ├── services/todo.service.js    # SQL queries ทั้งหมด
│   ├── validators/todo.validator.js
│   ├── routes/                     # index, health, todos
│   ├── middleware/errorHandler.js
│   └── utils/                      # AppError, asyncHandler
├── tests/
│   ├── global-setup.js             # สร้าง test DB + schema
│   ├── setup-env.js
│   └── todos.test.js               # 48 tests
├── Dockerfile
├── docker-compose.yml              # ทางเลือก: MariaDB + API ใน Docker
├── vitest.config.js
└── package.json
```

---

## ฐานข้อมูล

ฐานข้อมูลเริ่มต้นชื่อ `todo_list` ตาราง `todos` (ดู [`db/schema.sql`](db/schema.sql)):

| Column | Type | Notes |
|---|---|---|
| `id` | `INT UNSIGNED AUTO_INCREMENT` | Primary key |
| `title` | `VARCHAR(200)` | NOT NULL — ชื่อรายการ |
| `description` | `VARCHAR(1000)` | NOT NULL DEFAULT `''` |
| `completed` | `TINYINT(1)` | NOT NULL DEFAULT `0` (API คืนเป็น boolean) |
| `created_at` | `DATETIME(3)` | UTC — DEFAULT `UTC_TIMESTAMP(3)` |
| `updated_at` | `DATETIME(3)` | UTC — อัปเดตทุกครั้งที่แก้ไข |

- Index: `idx_todos_completed (completed)`, `idx_todos_created_at (created_at)`
- Charset `utf8mb4` รองรับภาษาไทยและ Emoji
- Timestamp ทั้งหมดเก็บเป็น UTC และ API คืนเป็น ISO-8601 (`2026-12-17T13:20:00.000Z`)

---

## เริ่มต้นใช้งาน

### สิ่งที่ต้องมี

- Node.js 20 ขึ้นไป
- MariaDB 10.4+ หรือ MySQL 8+ (เช่น MariaDB ใน XAMPP, MariaDB Server, หรือใช้ Docker จาก `docker-compose.yml`)

### 1) ติดตั้ง dependencies

```bash
npm install
```

### 2) ตั้งค่า environment

```bash
cp .env.example .env      # Windows PowerShell: Copy-Item .env.example .env
```

ค่าเริ่มต้นใน `.env.example` ตรงกับ MariaDB บนเครื่อง (`127.0.0.1:3306`, user `root`, ไม่มีรหัสผ่าน) — แก้ `DB_USER`, `DB_PASSWORD`, `DB_NAME` ตามเครื่องของคุณถ้าจำเป็น

### 3) เปิด MariaDB แล้วสร้างฐานข้อมูล

เปิด MariaDB/MySQL ให้ทำงานก่อน (เช่น เปิด MySQL module ใน XAMPP Control Panel) จากนั้น:

```bash
npm run db:init
```

คำสั่งนี้จะสร้าง database `todo_list` (ถ้ายังไม่มี) และสร้างตาราง `todos` จาก `db/schema.sql` — รันซ้ำได้ปลอดภัย

### 4) เริ่ม API Server

```bash
npm run dev     # โหมดพัฒนา (auto-restart เมื่อแก้ไฟล์)
# หรือ
npm start       # รันปกติ
```

ตรวจสอบว่า API พร้อมทำงาน:

```bash
curl http://localhost:3000/api/v1/health
# {"status":"ok","database":"connected","uptimeSeconds":1,"timestamp":"2026-12-17T13:20:00.000Z"}
```

### ทางเลือก: รันด้วย Docker Compose (MariaDB + API)

```bash
docker compose up -d --build
```

- API: http://localhost:3000/api/v1/health
- MariaDB: `localhost:3307` (user `todo` / password `todo_password` / database `todo_list`)
- schema ถูก apply อัตโนมัติผ่าน `/docker-entrypoint-initdb.d/schema.sql`

---

## API Reference

**Base URL:** `http://localhost:3000/api/v1`

### สรุป Endpoints

| Method | Endpoint | คำอธิบาย | Success |
|---|---|---|---|
| `GET` | `/health` | ตรวจสอบสถานะ API และการเชื่อมต่อฐานข้อมูล | `200` |
| `GET` | `/todos` | ดูรายการ todo ทั้งหมด (เรียงใหม่สุดก่อน) รองรับ `?status=all\|active\|completed` และ `?search=คำค้น` | `200` |
| `POST` | `/todos` | เพิ่มรายการ todo ใหม่ | `201` + `Location` |
| `GET` | `/todos/:id` | ดูรายการ todo ตาม id | `200` |
| `PUT` | `/todos/:id` | แทนที่รายการทั้งรายการ (`title` จำเป็น; `description`, `completed` มีค่าเริ่มต้น) | `200` |
| `PATCH` | `/todos/:id` | แก้ไขบางส่วน: `title`, `description`, `completed` (อย่างน้อย 1 ฟิลด์) | `200` |
| `DELETE` | `/todos/:id` | ลบรายการ todo | `204` |
| `DELETE` | `/todos/completed` | ลบรายการที่ `completed = true` ทั้งหมด | `200` |

### Response Envelope

- สำเร็จ: `{ "data": ... }` — list จะมี `meta` เพิ่ม: `{ total, active, completed, count }`
- ผิดพลาด: `{ "error": { "code": "...", "message": "...", "details": [...] | null } }`

### ตัวอย่างการใช้งาน

#### สร้าง todo

```http
POST /api/v1/todos
Content-Type: application/json

{
  "title": "เตรียมสไลด์นำเสนอโปรเจกต์",
  "description": "สรุปฟีเจอร์หลักและ Demo ให้ครบ 8 สไลด์"
}
```

`201 Created` — `Location: /api/v1/todos/1`

```json
{
  "data": {
    "id": 1,
    "title": "เตรียมสไลด์นำเสนอโปรเจกต์",
    "description": "สรุปฟีเจอร์หลักและ Demo ให้ครบ 8 สไลด์",
    "completed": false,
    "createdAt": "2026-12-17T13:20:00.000Z",
    "updatedAt": "2026-12-17T13:20:00.000Z"
  }
}
```

#### ดูรายการทั้งหมด / กรอง / ค้นหา

```http
GET /api/v1/todos
GET /api/v1/todos?status=active
GET /api/v1/todos?status=completed
GET /api/v1/todos?search=สไลด์&status=active
```

```json
{
  "data": [
    {
      "id": 1,
      "title": "เตรียมสไลด์นำเสนอโปรเจกต์",
      "description": "สรุปฟีเจอร์หลักและ Demo ให้ครบ 8 สไลด์",
      "completed": false,
      "createdAt": "2026-12-17T13:20:00.000Z",
      "updatedAt": "2026-12-17T13:20:00.000Z"
    }
  ],
  "meta": { "total": 6, "active": 4, "completed": 2, "count": 1 }
}
```

#### ทำเครื่องหมายว่าเสร็จสิ้น / แก้ไข / ย้อนกลับ

```http
PATCH /api/v1/todos/1
Content-Type: application/json

{ "completed": true }
```

```http
PATCH /api/v1/todos/1
Content-Type: application/json

{ "title": "ชื่อใหม่", "description": "รายละเอียดใหม่" }
```

```http
PATCH /api/v1/todos/1
Content-Type: application/json

{ "completed": false }
```

#### แทนที่ทั้งรายการ (PUT)

```http
PUT /api/v1/todos/1
Content-Type: application/json

{
  "title": "เตรียมสไลด์นำเสนอโปรเจกต์ (ฉบับเต็ม)",
  "description": "เพิ่ม Demo และ Q&A",
  "completed": true
}
```

#### ลบ

```http
DELETE /api/v1/todos/1        → 204 No Content (body ว่าง)
DELETE /api/v1/todos/completed → 200 { "data": { "deleted": 2 } }
```

### Error Codes

| HTTP | Code | เมื่อใด |
|---|---|---|
| `400` | `VALIDATION_ERROR` | ข้อมูลไม่ผ่าน validation (มี `details: [{ field, message }]`) |
| `400` | `INVALID_JSON` | request body เป็น JSON ที่ไม่สมบูรณ์ |
| `403` | `CORS_NOT_ALLOWED` | เรียกจาก origin ที่ไม่อยู่ใน `CORS_ORIGIN` |
| `404` | `TODO_NOT_FOUND` | ไม่พบ todo ตาม id ที่ระบุ |
| `404` | `ROUTE_NOT_FOUND` | ไม่พบ endpoint |
| `413` | `PAYLOAD_TOO_LARGE` | request body เกิน 100KB |
| `503` | `DATABASE_UNAVAILABLE` | เชื่อมต่อฐานข้อมูลไม่ได้ |

### Validation Rules

| Field | กฎ |
|---|---|
| `title` | จำเป็น, เป็นข้อความ, ตัดช่องว่างหัวท้ายแล้วต้องไม่ว่าง, ไม่เกิน 200 ตัวอักษร |
| `description` | ไม่บังคับ, เป็นข้อความ, ไม่เกิน 1,000 ตัวอักษร (ค่าเริ่มต้น `""`) |
| `completed` | ต้องเป็น boolean (`true` / `false`) เท่านั้น |
| `:id` | จำนวนเต็มบวก (เช่น `abc`, `0`, `-1`, `1.5` → `400 VALIDATION_ERROR`) |
| `status` (query) | `all` (ค่าเริ่มต้น), `active`, `completed` |
| `search` (query) | ข้อความไม่เกิน 100 ตัวอักษร, ค้นทั้ง `title` และ `description` |

---

## การทดสอบด้วย Postman

โฟลเดอร์ [`postman/`](postman) ประกอบด้วย:

| ไฟล์ | คำอธิบาย |
|---|---|
| `postman/Todo-List-API.postman_collection.json` | Collection พร้อม test scripts ครอบคลุม Create / Read / Update / Delete, filter, search, validation และ error cases |
| `postman/Todo-List-Local.postman_environment.json` | Environment `Todo List API — Local` (`baseUrl = http://localhost:3000/api/v1`) |

### วิธีรันใน Postman

1. เปิด Postman → **Import** → เลือกไฟล์ทั้งสองจากโฟลเดอร์ `postman/`
2. เลือก Environment **Todo List API — Local** ที่มุมขวาบน
3. คลิกขวาที่ Collection **Todo List API — CRUD & Persistence Tests** → **Run collection**
4. กด **Run Todo List API** — ทุก request มีการตรวจสอบด้วย `pm.test(...)` และเก็บ id ที่สร้างไว้ใน collection variables อัตโนมัติ

### วิธีรันด้วย Newman (CLI)

เริ่ม API Server ไว้ก่อน (`npm start`) แล้วรัน:

```bash
npm run test:postman
```

หรือสั่งตรง:

```bash
npx newman run postman/Todo-List-API.postman_collection.json \
  -e postman/Todo-List-Local.postman_environment.json --color off
```

### ผลการรันล่าสุด

| รายการ | ผลลัพธ์ |
|---|---|
| Requests | **30** (failed 0) |
| Test scripts | **30** (failed 0) |
| Assertions | **76** (failed 0) |
| Average response time | ~8 ms |

หลักฐานผลการรัน: [`docs/postman-newman-output.txt`](docs/postman-newman-output.txt) และ [`docs/postman-report.json`](docs/postman-report.json)

**ขอบเขตที่ Collection ทดสอบ**

1. **Health** — API และฐานข้อมูลเชื่อมต่อได้
2. **Create (POST)** — สร้างสำเร็จ (201 + Location header), ค่าเริ่มต้นถูกต้อง, เก็บภาษาไทยได้, empty title → 400, malformed JSON → 400
3. **Read (GET)** — list ทั้งหมดพร้อม `meta`, filter `status=active` / `completed`, ค้นหาด้วยคำไทย, `GET /:id`, ไม่พบ → 404, id ผิดรูปแบบ → 400
4. **Update (PATCH / PUT)** — mark completed, ตรวจสอบว่าบันทึกลงฐานข้อมูลจริงด้วยการ GET ซ้ำ, แก้ไข title/description, reopen, แทนที่ทั้งรายการด้วย PUT (id และ createdAt คงเดิม), อัปเดต id ที่ไม่มี → 404, body ว่าง → 400
5. **Delete (DELETE)** — ลบที่เสร็จแล้วทั้งหมด, ตรวจว่า GET ต่อได้ 404, ลบรายการเดี่ยว → 204, ลบซ้ำ → 404, id ผิดรูปแบบ → 400, cleanup ข้อมูลทดสอบ
6. **Misc** — unknown route → 404 `ROUTE_NOT_FOUND`

---

## Automated Tests (Vitest + Supertest)

รันบนฐานข้อมูลแยกต่างหาก (`TEST_DB_NAME` ค่าเริ่มต้น `todo_list_test`) โดยไม่กระทบข้อมูลจริงใน `todo_list`:

```bash
npm test
```

ผลล่าสุด: **48 passed (48)**

| กลุ่มการทดสอบ | สิ่งที่ครอบคลุม |
|---|---|
| Health & routing | health check, API info, unknown route 404 |
| Create (POST) | ค่าเริ่มต้น, Location header, UTF-8 ไทย/Emoji, trim, completed: true, validation 7 กรณี, ขอบเขต 200 ตัวอักษร, malformed JSON, non-object body |
| List / filter / search | empty list, เรียงลำดับใหม่สุดก่อน, `meta` ถูกต้อง, `status=active/completed/all`, status ไม่ถูกต้อง, search ใน title/description, escape `%` wildcard, search ยาวเกินกำหนด |
| Get by id | สำเร็จ, 404, id ผิดรูปแบบ 4 กรณี |
| PUT | แทนที่ครบถ้วน, updatedAt เปลี่ยน, createdAt คงเดิม, ต้องมี title, 404 |
| PATCH | mark completed, reopen, แก้บางฟิลด์, body ว่าง, ค่าผิด, 404 |
| DELETE | 204 body ว่าง, GET ต่อได้ 404, ลบซ้ำ 404, id ผิดรูปแบบ |
| Clear completed | ลบเฉพาะที่เสร็จแล้ว + รายงานจำนวน, กรณีไม่มีรายการเสร็จ |
| Persistence & integrity | ข้อมูลคงอยู่ข้ามคำขอ (จำลองการรีเฟรชหน้า), ตรวจสอบแถวใน MariaDB |
| CORS | origin ที่อนุญาตได้ header, origin แปลกปลอมได้ 403 |

---

## Environment Variables

| ตัวแปร | ค่าเริ่มต้น | คำอธิบาย |
|---|---|---|
| `NODE_ENV` | `development` | `development` / `production` / `test` |
| `PORT` | `3000` | พอร์ตของ API Server |
| `CORS_ORIGIN` | `http://localhost:5173,http://127.0.0.1:5173,http://localhost:4173,http://127.0.0.1:4173` | รายการ origin ที่อนุญาต คั่นด้วย comma |
| `DB_HOST` | `127.0.0.1` | MariaDB host |
| `DB_PORT` | `3306` | MariaDB port |
| `DB_USER` | `root` | MariaDB user |
| `DB_PASSWORD` | *(ว่าง)* | MariaDB password |
| `DB_NAME` | `todo_list` | ชื่อฐานข้อมูลหลัก |
| `TEST_DB_NAME` | `todo_list_test` | ชื่อฐานข้อมูลที่ใช้รัน automated tests |
| `DB_CONNECTION_LIMIT` | `10` | จำนวน connection สูงสุดใน pool |

> `.env` ถูก ignore โดย git — ห้าม commit ข้อมูลจริง ให้ใช้ `.env.example` เป็นแม่แบบ

---

## NPM Scripts

| คำสั่ง | คำอธิบาย |
|---|---|
| `npm start` | เริ่ม API Server |
| `npm run dev` | เริ่ม API Server พร้อม auto-restart (`node --watch`) |
| `npm run db:init` | สร้าง database และตาราง `todos` |
| `npm test` | รัน automated tests (Vitest) |
| `npm run test:watch` | รัน tests แบบ watch mode |
| `npm run test:postman` | รัน Postman collection ด้วย Newman (ต้องเปิด API Server ก่อน) |

---

## License

MIT
