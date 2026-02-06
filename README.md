# YouTube Title Analyzer

Analyze trending YouTube titles to improve your own. Discover patterns, get scoring, and track competitors.

## Features

- 🔥 **Trending Scanner** - Browse trending videos by region and category
- 📈 **Pattern Analysis** - Word frequency heatmaps and common patterns
- ✨ **Title Scorer** - Score your title ideas and get suggestions
- 👀 **Competitor Tracker** - Track channels and title performance

## Setup

### 1. Get a YouTube API Key

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project (or select existing)
3. Enable the **YouTube Data API v3**
4. Create credentials → API Key
5. (Optional) Restrict the key to YouTube Data API only

### 2. YOUTUBE_API_KEY usage (important)

- The server will use the YOUTUBE_API_KEY (if present) to call the YouTube Data API captions endpoints as an intermediate fallback when fetching transcripts/captions.
- This improves transcript availability for videos (including some unlisted videos) when captions exist and are accessible via the Data API.
- Behavior summary:
  - Primary: try the local python helper (if configured)
  - If that fails and YOUTUBE_API_KEY is set: call captions.list → captions.download and attempt to parse SRT/SBV/XML payloads
  - Final fallback: public timedtext endpoint (video.google.com/timedtext)
- If you hit HTTP 429 (quota exhausted or rate-limited), the server will surface the error; consider adding a key with higher quota or reducing request rates.

Set the key in your environment or `.env.local` before starting the server:

```bash
# Export env var (Linux / macOS)
export YOUTUBE_API_KEY=your_api_key_here

# OR put it in .env.local (copy from .env.example)
```

### 3. Install & Run

```bash
# Install dependencies
npm install

# Start the server
npm start
```

### 4. Open the Dashboard

Visit [http://localhost:3847](http://localhost:3847)

## API Endpoints

- `GET /api/status` - Check API configuration
- `GET /api/regions` - List available regions
- `GET /api/categories` - List video categories
- `GET /api/trending` - Get trending videos
- `GET /api/search` - Search videos by query

## Feature Flags

### ENABLE_RETRIEVER (creator-style bias)

If you maintain a per-channel history of prior titles (via `src/services/retriever.js`), you can enable a light creator-style bias during transcript → title generation.

Environment variables:

- `ENABLE_RETRIEVER=true` — turns on retriever-based similarity boosting (only applied when a channel fingerprint is available)

Request fields:

- Provide `channelId` (used as the retriever key)
- Provide `channelFingerprint` (or let the server derive it from tracked titles when `TRACKED_CHANNELS_PATH` is set)

When enabled and a fingerprint is present, each returned title may include fields like `retrieverScore`, `similar` (top matches), and `source: "retriever"`. The response also includes a top-level `fingerprint` payload with `fromCache`.

## Google Analytics / YouTube Analytics OAuth Integration

To enable the outcomes tracking feature (connecting your Google Analytics or YouTube Analytics data), configure the following environment variables:

### Required Environment Variables

| Variable | Description |
|----------|-------------|
| `GA_CLIENT_ID` | Google OAuth 2.0 Client ID (from Google Cloud Console) |
| `GA_CLIENT_SECRET` | Google OAuth 2.0 Client Secret |
| `GA_REDIRECT_URI` | OAuth callback URL (default: `http://localhost:3847/api/oauth/callback`) |
| `GA_TOKEN_ENCRYPTION_KEY` | 64-character hex string (32 bytes) for AES-256-GCM token encryption |

### Setup Instructions

1. **Create OAuth Credentials in Google Cloud Console:**
   - Go to [Google Cloud Console](https://console.cloud.google.com/apis/credentials)
   - Create OAuth 2.0 Client ID (Web application type)
   - Add authorized redirect URI: `http://localhost:3847/api/oauth/callback`
   - Enable the following APIs:
     - Google Analytics Data API
     - YouTube Analytics API

2. **Generate an encryption key:**
   ```bash
   # Generate a secure 32-byte hex key
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```

3. **Set environment variables:**
   ```bash
   export GA_CLIENT_ID="your-client-id.apps.googleusercontent.com"
   export GA_CLIENT_SECRET="your-client-secret"
   export GA_REDIRECT_URI="http://localhost:3847/api/oauth/callback"
   export GA_TOKEN_ENCRYPTION_KEY="your-64-char-hex-key"
   ```

   Or add to `.env.local`:
   ```
   GA_CLIENT_ID=your-client-id.apps.googleusercontent.com
   GA_CLIENT_SECRET=your-client-secret
   GA_REDIRECT_URI=http://localhost:3847/api/oauth/callback
   GA_TOKEN_ENCRYPTION_KEY=your-64-char-hex-key
   ```

### Security Notes

- **Never commit secrets** to version control
- Tokens are stored encrypted using AES-256-GCM
- The encrypted token file (`.ga-tokens.enc`) is gitignored
- In production, use HTTPS for the redirect URI
- Tokens are automatically refreshed when they expire

## Free Tier Limits

YouTube Data API free tier includes 10,000 units/day. Each trending request uses ~1 unit. The app caches results for 15 minutes to minimize API usage.

## Development

The project uses vanilla JavaScript for simplicity. No build step required.

```
├── server.js          # Express backend
├── public/
│   ├── index.html     # Dashboard HTML
│   ├── styles.css     # Styles
│   └── app.js         # Frontend JavaScript
├── PROGRESS.md        # Development progress
└── BACKLOG.md         # Feature ideas
```

## License

MIT
