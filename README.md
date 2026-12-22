# Kinolar sayti — REST API

Node.js + Express + PostgreSQL. JWT (httpOnly cookie), bcrypt, multer, Joi.

## Talablar

- Node.js 18 yoki undan yangi
- PostgreSQL 13 yoki undan yangi (`gen_random_uuid()` ishlatiladi)

## O'rnatish (Windows, VS Code terminal)

```powershell
npm install
copy .env.example .env
```

`.env` faylida `DATABASE_URL` ni o'zingizning PostgreSQL login/parolingizga moslang:

```
DATABASE_URL=postgresql://postgres:PAROLINGIZ@localhost:5432/kinolar_db
```

## Ma'lumotlar bazasi

1. Bazani yarating (pgAdmin 4 orqali yoki psql bilan):

```powershell
psql -U postgres -c "CREATE DATABASE kinolar_db;"
```

2. Jadvallarni yarating (ikki usuldan biri):

```powershell
psql -U postgres -d kinolar_db -f kinolar_sayti_schema.sql
```

yoki

```powershell
npm run db:init
```

Diqqat: schema fayli avval mavjud jadvallarni o'chirib, qaytadan yaratadi.

3. Superadmin yarating:

```powershell
npm run seed
```

## Superadmin login

| Email | Parol |
|-------|-------|
| superadmin@kinolar.uz | Super12345 |

Qiymatlarni `.env` dagi `SUPERADMIN_*` o'zgaruvchilari orqali almashtirish mumkin.

## Ishga tushirish

```powershell
npm run dev
```

yoki

```powershell
npm start
```

Server: `http://localhost:3000`, API: `http://localhost:3000/api`

## Postman

`postman_collection.json` faylini Postman'ga import qiling. Login qilgandan keyin `auth_token` cookie Postman tomonidan avtomatik saqlanadi. Collection o'zgaruvchilari (`movie_id`, `category_id`, `plan_id`, `review_id`, `user_id`, `movie_slug`) ni javoblardan olib to'ldiring.

Token `Authorization: Bearer <token>` header orqali ham qabul qilinadi.

## Endpointlar

| Metod | URL | Kim uchun |
|-------|-----|-----------|
| POST | /api/auth/register | Hamma |
| POST | /api/auth/login | Hamma |
| POST | /api/auth/logout | Login qilgan |
| GET | /api/profile | Login qilgan |
| PUT | /api/profile | Login qilgan |
| GET | /api/subscription/plans | Hamma |
| POST | /api/subscription/purchase | user |
| GET | /api/categories | Hamma |
| POST | /api/admin/categories | admin, superadmin |
| GET | /api/movies | Hamma |
| GET | /api/movies/{slug} | Hamma |
| GET | /api/favorites | user |
| POST | /api/favorites | user |
| DELETE | /api/favorites/{movie_id} | user |
| POST | /api/movies/{movie_id}/reviews | user |
| DELETE | /api/movies/{movie_id}/reviews/{review_id} | sharh egasi, admin, superadmin |
| GET | /api/admin/movies | admin, superadmin |
| POST | /api/admin/movies | admin, superadmin |
| PUT | /api/admin/movies/{movie_id} | admin, superadmin |
| DELETE | /api/admin/movies/{movie_id} | admin, superadmin |
| POST | /api/admin/movies/{movie_id}/files | admin, superadmin |
| PATCH | /api/admin/users/{user_id}/role | faqat superadmin |

## Yuklangan fayllar

Posterlar `uploads/posters`, video fayllar `uploads/movies` papkasiga saqlanadi va `http://localhost:3000/uploads/...` manzilida ochiladi.
