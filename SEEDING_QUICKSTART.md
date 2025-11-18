# Quick Start: Database Seeding for Frontend Team

## Quick Setup (3 Steps)

### 1. Add Sample Data Files

Place your 4 JSON scan files from your peer in:

```
endpoint/samples/
```

Files should be named like:

-   `wlan1_2025-11-03_20-31-00_.json`
-   `wlan1_2025-11-03_20-31-58_.json`
-   `wlan1_2025-11-03_20-32-39_.json`
-   `wlan1_2025-11-03_20-33-20_.json`

**Optional:** Add a floor plan image as `endpoint/samples/floorplan.png`

### 2. Run Database Migration (First Time Only)

```bash
cd server
npx prisma migrate dev --name add-user-relationships
npx prisma generate
```

### 3. Run Seed Script

```bash
cd server
npm run seed
```

---

## What You Get

After seeding completes, you'll have:

**Test User Account**

-   Email: `test@example.com`
-   Password: `password123`

**4 Endpoints** positioned at corners of a 10m x 7m room

**Active Floor Plan** ready for visualization

**Historical Scan Data** from your JSON files

**Calculated Device Positions** using trilateration

---

## Testing the API

### Get Auth Token

```bash
curl -X POST http://localhost:5001/api/login \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"password123"}'
```

Copy the `accessToken` from response.

### Get Latest Device Positions

```bash
curl http://localhost:5001/api/positions/latest \
  -H "Authorization: Bearer YOUR_TOKEN"
```

### Get Active Floor Plan

```bash
curl http://localhost:5001/api/floorplan/active \
  -H "Authorization: Bearer YOUR_TOKEN"
```

### Get All Endpoints

```bash
curl http://localhost:5001/api/endpoints
```

---

## Reset & Re-seed

To clear everything and start fresh:

```bash
cd server
npx prisma migrate reset  # Automatically runs seed after reset
```

---

## 📁 Expected File Structure

```
seng401-project-jahc/
├── endpoint/
│   └── samples/
│       ├── floorplan.png (optional)
│       ├── wlan1_*.json (your 4 scan files)
│       └── ... (other files)
├── server/
│   ├── prisma/
│   │   ├── seed.js  (seeding script)
│   │   ├── SEED_README.md (detailed guide)
│   │   └── schema.prisma
│   └── package.json
└── SEEDING_QUICKSTART.md (this file)
```

---

## Common Issues

### "No sample scan files found"

→ Add JSON files to `endpoint/samples/` directory

### "Module not found"

→ Run `npm install` in the server directory

### "Unique constraint violation"

→ Run `npx prisma migrate reset` to clear database

### "Error calculating positions"

→ Check that your scan JSON files have valid RSSI values

---

## Sample Data Format

Your JSON files should look like:

```json
{
    "timestamp": "2025-11-03",
    "readings": [
        {
            "mac": "4a:c6:77:5e:b8:fd",
            "rssi": "-90",
            "localTime": "20:31:03.016016"
        }
    ]
}
```

---

## For More Details

See `server/prisma/SEED_README.md` for:

-   Customizing seed data
-   Understanding the trilateration algorithm
-   Advanced configuration
-   Troubleshooting guide

---

## Ready to Test!

Once seeded, your frontend can:

1. Log in with test credentials
2. Fetch device positions in real-time
3. Display floor plan with device locations
4. View endpoint status
5. Test all API endpoints

**Happy Testing!**
