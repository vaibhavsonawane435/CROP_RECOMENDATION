# 🌾 Farmer Connect — Backend API

A full-featured backend for the **Farmer Connect** platform built with Node.js, Express, MongoDB, Redis, Socket.IO and OpenAI.

## Features

| Module | Description |
|---|---|
| **Auth** | 3-step OTP registration, JWT access + refresh tokens, passwordless login |
| **AI Crop Advisor** | GPT-4o-mini powered Q&A, session history, seasonal tips, advice rating |
| **Finance Tracker** | Income/expense tracking, P&L summary, loan management, PDF reports |
| **Market & Trade** | Live commodity prices, 30-day trend charts, nearby market finder |
| **Community** | Posts, comments, likes, real-time chat via WebSocket |
| **Land Records** | Survey number, 7/12 docs, soil reports, admin verification |
| **Land Selling** | List land, buyer negotiation, mark as sold |
| **Equipment Sharing** | List/book/pay for equipment, availability calendar, ratings |
| **Weather** | Current + 7-day forecast via OpenWeatherMap, push alerts |
| **Notifications** | Real-time push via Socket.IO, history, unread count |
| **WebSockets** | 4 namespaces: /chat /market /weather /notification |
| **Redis** | Caching, pub/sub, rate limiting, socket session tracking |
| **Cron Jobs** | Weather fetch, market sync, loan reminders, weekly AI tips |

---

## Project Structure

```
farmer-connect/
├── server.js                    # Entry point
├── src/
│   ├── app.js                   # Express app + route mounting
│   ├── config/
│   │   ├── db.js                # MongoDB connection
│   │   └── redis.js             # Redis client
│   ├── models/                  # 19 Mongoose models
│   ├── controllers/             # 18 controller files
│   ├── routes/                  # 14 route files
│   ├── services/                # 13 service files
│   ├── middleware/              # auth, role, rateLimit, cache, upload, error
│   ├── sockets/                 # Socket.IO namespace handlers
│   ├── jobs/                    # Cron job workers
│   └── utils/                   # logger, apiResponse, pagination, geo, token
```

---

## Quick Start

### 1. Clone and install
```bash
git clone <repo>
cd farmer-connect
npm install
```

### 2. Configure environment
```bash
cp .env.example .env
# Fill in MONGO_URI, JWT secrets, OpenAI key, etc.
```

### 3. Start development server
```bash
npm run dev
```

### 4. Docker (optional)
```bash
docker build -t farmer-connect .
docker run -p 5000:5000 --env-file .env farmer-connect
```

---

## API Base URL

```
http://localhost:5000/api
```

### Health Check
```
GET http://localhost:5000/health
```

---

## Authentication Flow

```
STEP 1 — POST /api/auth/send-otp
Body: { phone: "9876543210", purpose: "phone_verification" }
→ OTP sent to phone via SMS

STEP 2 — POST /api/auth/verify-otp
Body: { phone: "9876543210", otp: "452187", purpose: "phone_verification" }
→ Returns: { verificationToken: "abc123..." }

STEP 3 — POST /api/auth/register
Body: { verificationToken: "abc123...", name: "Ravi Kumar", password: "secret123" }
→ Returns: { accessToken, user }
```

All protected routes require:
```
Authorization: Bearer <accessToken>
```

---

## WebSocket Connection

```javascript
import { io } from "socket.io-client";

// Chat (authenticated)
const chat = io("http://localhost:5000/chat", {
  auth: { token: accessToken }
});
chat.emit("chat:join", { room: "general" });
chat.on("chat:message", (msg) => console.log(msg));

// Market prices (public)
const market = io("http://localhost:5000/market");
market.on("market:snapshot", (prices) => console.log(prices));

// Notifications (authenticated)
const notif = io("http://localhost:5000/notification", {
  auth: { token: accessToken }
});
notif.on("notification:new", (n) => console.log(n));
```

---

## Key API Endpoints

### Auth
| Method | Route | Description |
|---|---|---|
| POST | `/api/auth/send-otp` | Send OTP to phone/email |
| POST | `/api/auth/verify-otp` | Verify OTP → get verificationToken |
| POST | `/api/auth/register` | Register with verificationToken |
| POST | `/api/auth/login` | Login with password |
| POST | `/api/auth/login-otp` | Passwordless OTP login |
| POST | `/api/auth/refresh-token` | Rotate access token |
| POST | `/api/auth/forgot-password` | Send reset OTP |
| POST | `/api/auth/reset-password` | Reset password with OTP |
| GET  | `/api/auth/me` | Get current user |
| POST | `/api/auth/logout` | Logout |

### AI Crop Advisor
| Method | Route | Description |
|---|---|---|
| POST | `/api/ai/ask` | Ask AI a farming question |
| GET  | `/api/ai/sessions` | List AI chat sessions |
| GET  | `/api/ai/sessions/:id` | Get session with messages |
| GET  | `/api/ai/history` | Past advice records |
| GET  | `/api/ai/seasonal-tips` | Seasonal tips by location |

### Finance
| Method | Route | Description |
|---|---|---|
| GET  | `/api/finance/transactions` | List transactions |
| POST | `/api/finance/transactions` | Add transaction |
| GET  | `/api/finance/summary` | Monthly P&L |
| GET  | `/api/finance/report/pdf` | Download PDF report |
| GET  | `/api/finance/loans` | List loans |
| POST | `/api/finance/loans` | Add loan |
| POST | `/api/finance/loans/:id/repayment` | Record repayment |

### Market
| Method | Route | Description |
|---|---|---|
| GET | `/api/market/prices` | Latest commodity prices |
| GET | `/api/market/prices/:commodity/trend` | 30-day price trend |
| GET | `/api/market/nearby` | Nearby markets by GPS |
| GET | `/api/market/commodities` | List all commodities |

### Equipment Sharing
| Method | Route | Description |
|---|---|---|
| GET  | `/api/equipment` | Browse equipment |
| POST | `/api/equipment` | List your equipment |
| POST | `/api/equipment/:id/book` | Book equipment |
| PATCH | `/api/equipment/bookings/:id/confirm` | Confirm booking |
| PATCH | `/api/equipment/bookings/:id/complete` | Mark complete + rate |

---

## Environment Variables

| Variable | Required | Description |
|---|---|---|
| `MONGO_URI` | ✅ | MongoDB connection string |
| `JWT_ACCESS_SECRET` | ✅ | Access token secret |
| `JWT_REFRESH_SECRET` | ✅ | Refresh token secret |
| `REDIS_URL` | | Redis URL (default: localhost:6379) |
| `OPENAI_API_KEY` | | For AI Crop Advisor |
| `OPENWEATHER_API_KEY` | | For weather features |
| `RAZORPAY_KEY_ID` | | Equipment payment |
| `RAZORPAY_KEY_SECRET` | | Equipment payment |

---

## Tech Stack

- **Runtime**: Node.js 20+
- **Framework**: Express.js
- **Database**: MongoDB + Mongoose
- **Cache / PubSub**: Redis (ioredis)
- **Real-time**: Socket.IO
- **AI**: OpenAI GPT-4o-mini
- **Auth**: JWT (access + refresh) + OTP
- **Payments**: Razorpay
- **PDF**: PDFKit
- **Cron**: node-cron
- **Validation**: express-validator

---

*Built as a full-stack engineering project for rural Indian farmers.*
