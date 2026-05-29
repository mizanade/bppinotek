# INOTEK BPP MVP Demo Guide

## Tujuan MVP

Dashboard BPP untuk mengelola UMKM, produk fashion, publish katalog ke ION/ONIX, menerima flow select/init/confirm/status.

## Prasyarat

- Node.js
- Yarn
- Docker
- PostgreSQL via docker-compose
- ONIX berjalan di localhost:8081
- Cloudinary credentials
- File `.env` sudah diisi

## Cara Menjalankan

```bash
# 1. Jalankan PostgreSQL
docker compose up -d

# 2. Install dependencies
yarn install

# 3. Setup database
yarn prisma migrate dev --name init

# 4. Generate Prisma Client
yarn prisma generate

# 5. Jalankan dev server
yarn dev
```

Buka http://localhost:3000

## Flow Demo

### 1. Tambah Merchant

1. Buka **Merchants** di sidebar.
2. Isi form:
   - Nama UMKM: `Fashion UMKM INOTEK`
   - Deskripsi: `UMKM fashion binaan INOTEK Foundation`
   - Email: `cs@inotek.org`
   - Telepon: `08001234567`
   - Alamat: `Malang, Jawa Timur, Indonesia`
3. Klik **Simpan Merchant**.
4. Merchant muncul di tabel dengan status ACTIVE.

### 2. Tambah Produk

1. Buka **Products** di sidebar.
2. Klik **Tambah Produk**.
3. Pilih merchant yang sudah dibuat.
4. Isi form produk fashion.
5. Upload foto produk (JPG/PNG/WEBP, max 5MB).
6. Klik **Simpan Produk**.
7. Produk muncul di tabel dengan status DRAFT.

### 3. Publish ke ION

1. Di tabel **Products**, klik **Publish to ION** pada produk DRAFT.
2. Tombol berubah menjadi **Publishing...**.
3. Jika ONIX merespon ACK:
   - Status produk berubah menjadi PUBLISHED.
   - ION IDs (catalog, resource, offer) muncul.
4. Jika NACK:
   - Error message merah muncul dengan detail dari ONIX.

### 4. Simulasi Flow BAP

#### Select

```bash
POST http://localhost:3000/api/ion/select
```

Body: lihat contoh di bawah.

#### Init

```bash
POST http://localhost:3000/api/ion/init
```

Body: lihat contoh di bawah.

#### Confirm

```bash
POST http://localhost:3000/api/ion/confirm
```

Body: lihat contoh di bawah.

#### Status

```bash
POST http://localhost:3000/api/ion/status
```

Body: lihat contoh di bawah.

### 5. Update Status Order

1. Buka **Orders** di sidebar.
2. Pilih status baru dari dropdown (CONFIRMED, PACKING, SHIPPED, DELIVERED, CANCELLED).
3. Klik **Update Status**.
4. Halaman refresh dengan status terbaru.

## Endpoint API

| Method | Endpoint | Deskripsi |
|--------|----------|-----------|
| GET | `/api/merchants` | Daftar merchant |
| POST | `/api/merchants` | Tambah merchant |
| GET | `/api/products` | Daftar produk |
| POST | `/api/products` | Tambah produk (JSON) |
| POST | `/api/products/with-image` | Tambah produk + upload gambar |
| GET | `/api/products/:id` | Detail produk |
| PATCH | `/api/products/:id` | Update produk |
| DELETE | `/api/products/:id` | Hapus produk |
| POST | `/api/products/:id/publish` | Publish produk ke ION |
| POST | `/api/ion/select` | Select flow |
| POST | `/api/ion/init` | Init flow |
| POST | `/api/ion/confirm` | Confirm flow |
| POST | `/api/ion/status` | Status flow |
| PATCH | `/api/orders/:id/status` | Update status order |
| GET | `/api/dashboard/stats` | Statistik dashboard |

## Contoh Payload

### Select

```json
{
  "context": {
    "version": "2.0.0",
    "action": "select",
    "timestamp": "2026-05-21T17:00:00.000Z",
    "messageId": "msg-select-001",
    "transactionId": "txn-inotek-demo-001",
    "bapId": "buyer-app-demo",
    "bapUri": "https://buyer-app-demo.example.com/ion/callback",
    "bppId": "zanova",
    "bppUri": "https://api.bpp-dev.ikantude.com/ion/callback",
    "ttl": "PT30S",
    "networkId": "ion.id/ion-launch"
  },
  "message": {
    "contract": {
      "participants": [{ "id": "provider-fashion-inotek-001", "role": "PROVIDER" }],
      "commitments": [{
        "id": "commitment-001",
        "resources": [{ "id": "ISI_ION_RESOURCE_ID", "quantity": { "count": 1 } }],
        "offers": [{ "id": "ISI_ION_OFFER_ID" }]
      }]
    }
  }
}
```

### Init

```json
{
  "context": {
    "version": "2.0.0",
    "action": "init",
    "timestamp": "2026-05-21T17:30:00.000Z",
    "messageId": "msg-init-001",
    "transactionId": "ISI_TRANSACTION_ID",
    "bapId": "buyer-app-demo",
    "bapUri": "https://buyer-app-demo.example.com/ion/callback",
    "bppId": "zanova",
    "bppUri": "https://api.bpp-dev.ikantude.com/ion/callback",
    "ttl": "PT30S",
    "networkId": "ion.id/ion-launch"
  },
  "message": {
    "contract": {
      "participants": [
        { "id": "provider-fashion-inotek-001", "role": "PROVIDER" },
        {
          "id": "buyer-001",
          "role": "BUYER",
          "person": { "name": "Mizan" },
          "contact": { "phone": "081234567890", "email": "buyer@example.com" },
          "address": {
            "name": "Rumah Mizan",
            "building": "Jl. Contoh No. 1",
            "locality": "Lowokwaru",
            "city": "Malang",
            "state": "Jawa Timur",
            "country": "IDN",
            "area_code": "65141"
          }
        }
      ],
      "commitments": [{
        "id": "commitment-001",
        "resources": [{ "id": "ISI_ION_RESOURCE_ID", "quantity": { "count": 1 } }],
        "offers": [{ "id": "ISI_ION_OFFER_ID" }]
      }],
      "settlements": [{ "id": "settlement-001", "settlementAttributes": { "method": "PREPAID", "paymentRail": "QRIS", "collectedBy": "BAP" } }]
    }
  }
}
```

### Confirm

Gunakan body yang sama dengan Init, tambahkan field `contract.settlements[0].settlementAttributes.status: "PAID"`.

### Status

```json
{
  "context": {
    "version": "2.0.0",
    "action": "status",
    "timestamp": "2026-05-21T18:00:00.000Z",
    "messageId": "msg-status-001",
    "transactionId": "ISI_TRANSACTION_ID",
    "bapId": "buyer-app-demo",
    "bapUri": "https://buyer-app-demo.example.com/ion/callback",
    "bppId": "zanova",
    "bppUri": "https://api.bpp-dev.ikantude.com/ion/callback",
    "ttl": "PT30S",
    "networkId": "ion.id/ion-launch"
  },
  "message": {
    "contract": { "id": "ISI_EXTERNAL_ORDER_ID" }
  }
}
```

## Catatan MVP

- Status order: CREATED, CONFIRMED, PACKING, SHIPPED, DELIVERED, CANCELLED
- Warna utama: #3285e6
- Database: PostgreSQL via Docker (port 5430)
- Storage gambar: Cloudinary
- ION Network: Sandbox (ion-sandbox)
- ONIX endpoint: http://localhost:8081/bap/caller/publish
