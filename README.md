# uRAO Market Price Tracker

A friends-only market price logging website for the uARO Ragnarok Online server using Next.js.

## Features

- ✅ **Authentication** - Invite code based access control
- ✅ **Price Tracking** - Track historical market prices from vendor listings
- ✅ **Automated Scraping** - Server-side scraper with uARO authentication
- ✅ **Data Aggregation** - Hourly price snapshots (min, avg, max prices)
- ✅ **Real-time Stats** - Dashboard with market statistics
- ✅ **Manual Trigger** - Trigger scrapes on-demand via UI
- ✅ **Responsive UI** - Clean interface with Tailwind CSS + shadcn/ui

## Tech Stack

- **Frontend**: Next.js 16 (App Router), React 19, TypeScript
- **Backend**: Next.js API Routes, PostgreSQL
- **Scraping**: Cheerio, Custom rate limiter
- **Auth**: Session-based with invite codes
- **UI**: Tailwind CSS, shadcn/ui, Radix UI

## Quick Start

See [QUICK_START.md](./QUICK_START.md) for detailed setup instructions.

### 1. Install Dependencies

```bash
npm install
```

### 2. Setup PostgreSQL

Follow [DATABASE_SETUP.md](./DATABASE_SETUP.md)

Quick version:
```bash
# Create database and user
psql -U postgres
CREATE DATABASE urao_helper;
CREATE USER urao_user WITH PASSWORD 'your_password';
GRANT ALL PRIVILEGES ON DATABASE urao_helper TO uaro_user;
\q

# Run migrations
psql -U urao_user -d urao_helper -f migrations/001_initial.sql
```

### 3. Configure Environment

```bash
cp .env.example .env
```

Edit `.env`:
```env
DATABASE_URL=postgresql://urao_user:your_password@localhost:5432/urao_helper
UARO_USERNAME=your_uaro_username
UARO_PASSWORD=your_uaro_password
```

### 4. Start Development Server

```bash
npm run dev
```

Visit: http://localhost:3000/login

Login with invite code: `INITIAL-ACCESS-2024`

## Testing

### Test Database Connection

```bash
npx tsx scripts/test-db-connection.ts
```

### Test Scraper (with uARO auth)

**Important**: uARO has CAPTCHA protection. You need to use cookie-based authentication.

See [CAPTCHA_WORKAROUND.md](./CAPTCHA_WORKAROUND.md) for setup instructions.

Quick version:
1. Copy `.uaro-cookies.example` to `.uaro-cookies`
2. Login at https://uaro.net/cp/ manually
3. Export session cookies from browser DevTools
4. Add cookies to `.uaro-cookies` file

Then test:
```bash
npx tsx scripts/test-scraper-auth.ts
```

## Project Structure

```
├── app/
│   ├── api/              # API routes
│   │   ├── auth/         # Authentication endpoints
│   │   ├── items/        # Items data endpoints
│   │   └── scraper/      # Scraper control endpoints
│   ├── items/            # Items list page
│   ├── login/            # Login page
│   └── page.tsx          # Root redirect
├── components/           # React components
│   ├── ui/               # shadcn/ui components
│   ├── data-table.tsx    # Items table
│   ├── scraper-status.tsx
│   └── logout-button.tsx
├── lib/
│   ├── auth/             # Session management
│   ├── db/               # Database queries & connection
│   └── scraper/          # Scraper implementation
│       ├── uaro-auth.ts  # uARO authentication
│       ├── crawler.ts    # Page crawling
│       ├── parser.ts     # HTML parsing
│       ├── aggregator.ts # Price aggregation
│       └── pipeline.ts   # Orchestration
├── migrations/           # Database migrations
└── scripts/              # Utility scripts
```

## How It Works

### 1. Scraping Pipeline

```
uARO Login → Fetch Vendor Pages → Parse HTML →
Normalize Items → Aggregate Prices → Store Snapshots
```

### 2. Data Flow

```
Scraper → PostgreSQL → API Routes → Next.js Pages → UI
```

### 3. Item Normalization

Items are normalized using a canonical key:
```
{itemId}_{refineLevel}_{sortedCards}
```

Examples:
- `1234_0_` - Basic item
- `1234_7_` - +7 refined item
- `1234_7_CardA,CardB` - +7 with cards

### 4. Price Snapshots

Instead of storing raw listings, we aggregate:
- **Min Price** - Lowest price found
- **Avg Price** - Average of all listings
- **Max Price** - Highest price found
- **Sample Count** - Number of listings aggregated

Snapshots are created hourly to save storage.

## API Endpoints

### Authentication
- `POST /api/auth/login` - Login with invite code
- `POST /api/auth/logout` - Logout
- `GET /api/auth/session` - Check session

### Items
- `GET /api/items` - List items (paginated, searchable)
- `GET /api/items/[id]` - Item details
- `GET /api/items/[id]/history` - Price history

### Scraper
- `POST /api/scraper/trigger` - Trigger manual scrape
- `GET /api/scraper/status` - Get scraper status

## Deployment

### VPS Deployment

Recommended specs:
- 1 vCPU
- 1-2GB RAM
- 25GB SSD
- $5-7/month (Hetzner, DigitalOcean, Vultr)

Steps:
1. Install PostgreSQL
2. Clone repository
3. Install dependencies
4. Run migrations
5. Configure environment
6. Build Next.js: `npm run build`
7. Start with PM2: `pm2 start npm --name urao-helper -- start`
8. Setup nginx reverse proxy
9. Setup cron job for automatic scraping

### Cron Job (Automatic Scraping)

```bash
# Edit crontab
crontab -e

# Add hourly scrape (every hour at minute 0)
0 * * * * curl -X POST http://localhost:3000/api/scraper/trigger \
  -H "Cookie: session_token=YOUR_SESSION_TOKEN" \
  >> /var/log/urao-scraper.log 2>&1
```

## Configuration

### Environment Variables

| Variable | Description | Required |
|----------|-------------|----------|
| `DATABASE_URL` | PostgreSQL connection string | Yes |
| `UARO_USERNAME` | uARO account username | Yes (for scraping) |
| `UARO_PASSWORD` | uARO account password | Yes (for scraping) |
| `UARO_BASE_URL` | uARO base URL | No (default: https://uaro.net) |
| `SCRAPER_RATE_LIMIT_MS` | Delay between requests | No (default: 2000) |
| `SCRAPER_MAX_PAGES` | Max pages to scrape | No (default: 600) |
| `SESSION_EXPIRE_DAYS` | Session expiry | No (default: 30) |

### Rate Limiting

Default: 2 seconds between requests

Adjust in `.env`:
```env
SCRAPER_RATE_LIMIT_MS=3000
```

Or in code:
```typescript
const scraper = new ScraperPipeline(3000) // 3 seconds
```

## Troubleshooting

### Database Issues

See [DATABASE_SETUP.md](./DATABASE_SETUP.md)

### Scraper Issues

**CAPTCHA required**: uARO has Google reCAPTCHA v2 on login. Use cookie-based authentication:
- See [CAPTCHA_WORKAROUND.md](./CAPTCHA_WORKAROUND.md) for detailed instructions
- Quick: Login manually, export cookies from browser, save to `.uaro-cookies` file

**Login fails**: Check uARO credentials in `.env` (though cookies are recommended)

**No listings found**: HTML structure may have changed, adjust `lib/scraper/parser.ts`

**Cookies expired**: Session cookies last 7-30 days. Re-export from browser when expired.

### Common Errors

| Error | Solution |
|-------|----------|
| `ECONNREFUSED` | PostgreSQL not running |
| `password authentication failed` | Check DATABASE_URL password |
| `database does not exist` | Run migrations |
| `Unauthorized` | Check session/invite code |

## Development

### Adding New Features

1. Database changes: Create new migration in `migrations/`
2. API endpoints: Add route in `app/api/`
3. Components: Add to `components/`
4. Pages: Add to `app/`

### Code Style

- TypeScript strict mode
- ESLint + Prettier
- Tailwind CSS for styling
- Server Components by default

## Contributing

This is a private project for friends. If you'd like to contribute:

1. Fork the repository
2. Create feature branch
3. Make changes
4. Submit pull request

## License

Private project - not licensed for public use.

## Support

Questions? Issues?
- Check documentation files
- Review error messages
- Test with diagnostic scripts

## Credits

Built with ❤️ for the uARO community

Created by: LordGrim
