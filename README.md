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
