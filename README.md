# LFG CRM MVP

CRM mới cho quản lý license MT5, đại lý/sale, sản phẩm bot, order thanh toán và nền PayOS webhook.

## Stack

- Next.js App Router
- TypeScript
- Prisma
- SQLite

## Cài đặt

```bash
npm.cmd install
copy .env.example .env
npm.cmd run db:init
npm.cmd run seed
npm.cmd run dev
```

`db:init` tạo migration SQL bằng Prisma diff rồi áp vào SQLite bằng `node:sqlite`. Cách này tránh lỗi schema engine khi Prisma CLI ghi SQLite trong một số môi trường Windows.

## License API tương thích EA cũ

EA vẫn gọi `GET` với các tham số cũ:

```text
/api/license/NIGHTFURY?id={MT5_ID}&hwid={HWID}&v={BOT_VERSION}&time={TIME}&rand={RAND}
```

Response là plain text:

- `AUTH_OK`
- `AUTH_EXPIRED`
- `AUTH_BLOCKED`
- `AUTH_DENIED_MACHINE`
- `UPDATE_REQUIRED`
- `AUTH_DENIED`

## Product code MVP

- `NIGHTFURY`
- `LFG_REBATE`
- `RAINBOW`

## Migrate Google Sheet CSV

Export Google Sheet cũ thành CSV với 6 cột:

```text
ID,HWID,Status,Expiry,Register Date,Register Name
```

Sau đó chạy:

```bash
npm.cmd run migrate:sheet -- ./old-sheet.csv NIGHTFURY
```

Script sẽ tách cột `ID` nếu có nhiều tài khoản MT5 cách nhau bằng dấu phẩy.
