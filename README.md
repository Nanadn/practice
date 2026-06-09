# ⚡ CoachFeed - Realtime Coaching Feed Application

A full-stack realtime coaching feed application built with **Node.js/Express**, **Next.js**, **MongoDB**, **Redis**, and **Socket.IO**.

## Architecture

```
┌─────────────────────┐     REST API      ┌──────────────────────────┐
│                     │ ◄──────────────── │                          │
│   Next.js Frontend  │                    │   Express Backend        │
│   (Port 3000)       │     Socket.IO      │   (Port 4000)           │
│                     │ ◄═══════════════► │                          │
└─────────────────────┘                    └──────┬─────────┬────────┘
                                                  │         │
                                          ┌───────▼──┐  ┌───▼──────┐
                                          │ MongoDB  │  │  Redis   │
                                          │ (27017)  │  │  (6379)  │
                                          └──────────┘  └──────────┘
```

## Features

- **REST APIs**: `GET /feed` (with Redis caching) and `POST /feed`
- **Realtime Updates**: Socket.IO broadcasts new feeds to all connected clients
- **Redis Caching**: 30-second TTL cache on `GET /feed`, auto-invalidated on `POST`
- **Duplicate Prevention**: Event ID-based deduplication on the client
- **Auto-Reconnection**: Socket.IO reconnects with exponential backoff
- **Graceful Degradation**: App works without Redis (falls back to DB)
- **Loading/Error States**: Full UX with loading spinners, error messages, retry buttons
- **Premium Dark UI**: Glassmorphism, gradient accents, micro-animations

## Prerequisites

- **Node.js** 18+ and **npm**
- **MongoDB** (local or Docker)
- **Redis** (local or Docker)
- **Docker & Docker Compose** (recommended for MongoDB + Redis)

## Quick Start

### 1. Start MongoDB & Redis (Docker)

```bash
docker-compose up -d
```

### 2. Setup Backend

```bash
cd backend
cp .env.example .env    # Edit if needed
npm install
npm run dev             # Starts on port 4000
```

### 3. Setup Frontend

```bash
cd frontend
npm install
npm run dev             # Starts on port 3000
```

### 4. Open the App

- **Home Page**: [http://localhost:3000](http://localhost:3000) — View feeds in realtime
- **Admin Page**: [http://localhost:3000/admin](http://localhost:3000/admin) — Create new feeds

## API Endpoints

| Method | Endpoint  | Description            | Cache  |
|--------|-----------|------------------------|--------|
| GET    | `/feed`   | Fetch all feeds        | Redis (30s TTL) |
| POST   | `/feed`   | Create a new feed      | Invalidates cache |
| GET    | `/health` | Server health check    | None   |

### POST /feed Body

```json
{
  "title": "Stay Consistent",
  "content": "Consistency beats intensity every time...",
  "author": "Coach Mike",
  "category": "motivation",
  "tags": ["discipline", "habits"]
}
```

### Categories

`motivation` | `fitness` | `nutrition` | `mindset` | `recovery` | `general`

## Socket.IO Events

| Event               | Direction       | Description                    |
|---------------------|-----------------|--------------------------------|
| `feed:new`          | Server → Client | New feed created               |
| `feed:refresh`      | Server → Client | Full feed list after reconnect |
| `feed:request-refresh` | Client → Server | Client requests full refresh |
| `connection:established` | Server → Client | Connection confirmed        |

## Project Structure

```
task/
├── backend/
│   ├── config/
│   │   ├── db.js           # MongoDB connection with retry
│   │   └── redis.js        # Redis client with reconnection
│   ├── middleware/
│   │   └── cache.js        # Redis cache middleware
│   ├── models/
│   │   └── Feed.js         # Mongoose Feed schema
│   ├── routes/
│   │   └── feed.js         # GET & POST /feed routes
│   ├── server.js           # Express + Socket.IO server
│   ├── package.json
│   └── .env.example
├── frontend/
│   ├── components/
│   │   ├── FeedCard.js     # Feed card component
│   │   ├── FeedForm.js     # Feed creation form
│   │   └── Layout.js       # Shared layout + navbar
│   ├── context/
│   │   └── SocketContext.js # Socket.IO provider + dedup
│   ├── pages/
│   │   ├── _app.js         # App wrapper
│   │   ├── index.js        # Home page (feed list)
│   │   └── admin.js        # Admin page (create feed)
│   ├── styles/
│   │   └── globals.css     # Premium dark-mode styles
│   ├── next.config.js
│   └── package.json
├── docker-compose.yml      # MongoDB + Redis services
└── README.md
```

## Key Design Decisions

1. **Redis Graceful Degradation** — If Redis is down, the app continues working (DB-only mode)
2. **Event Deduplication** — Each Socket.IO event carries a UUID `eventId`; clients track processed IDs to prevent duplicates
3. **Cache Invalidation** — POST /feed invalidates the Redis cache immediately, ensuring fresh data on next GET
4. **Reconnection Handling** — On Socket.IO reconnect, clients request a full feed refresh to catch missed events
5. **Scalability** — Socket.IO + Redis adapter can be added for multi-server deployment
