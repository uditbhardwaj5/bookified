# Bookified 📚🎙️

**Bookified** transforms your books into interactive AI voice conversations. Upload PDF books and discuss concepts, chapters, characters, or summaries in real time using conversational voice synthesis powered by **Vapi** and **ElevenLabs**.

Built as a decoupled full-stack monorepo featuring a **Next.js 16 (React 19)** frontend, an **Express & TypeScript** backend, **MongoDB & Mongoose** data storage, **Razorpay** payment processing, and a built-in **Admin Dashboard**.

---

## 🏛️ Architecture Overview

Bookified uses a decoupled monorepo architecture:

```
bookified/
├── backend/                       # Express + TypeScript Backend
│   ├── src/
│   │   ├── config/                # DB connection, constants, Razorpay setup
│   │   ├── controllers/           # Auth, Admin, Subscription, Book, Session, Vapi, Voice, Upload
│   │   ├── middlewares/           # JWT Auth & Error Handling
│   │   ├── models/                # User, Book, BookSegment, VoiceSession, Payment
│   │   ├── routes/                # REST API endpoints
│   │   ├── utils/                 # Token, Slug, and Admin Seeding utilities
│   │   └── server.ts              # Express Server Entry Point
│   ├── uploads/                   # Local file storage for PDF books & covers
│   ├── public/voices/             # Local voice preview MP3 files
│   ├── .env.example
│   └── package.json
│
├── frontend/                      # Next.js 16 (React 19) + Tailwind CSS Frontend
│   ├── app/                       # App Router (Pages, Layout, Global Styles)
│   │   ├── (root)/
│   │   │   ├── admin/             # Admin Dashboard (User & Book Management)
│   │   │   ├── books/new/         # PDF Upload & Text Parsing Flow
│   │   │   ├── subscriptions/     # Pricing Plans & Razorpay Checkout
│   │   │   └── page.tsx           # Home & Multi-tab Book Library
│   │   └── books/[slug]/          # Book Detail & Real-time Voice Chat Session
│   ├── components/                # UI Components, Navbar, AuthModal, UserMenu, VapiControls
│   ├── context/                   # AuthContext & SubscriptionContext
│   ├── hooks/                     # useAuth, useSubscription, useVapi
│   ├── lib/                       # REST API Client, Constants, Utilities
│   ├── public/                    # Static Assets, Logos, PDF.js Worker, Voice MP3s
│   ├── .env.example
│   └── package.json
│
└── package.json                   # Root Monorepo Scripts
```

---

## ✨ Core Features

### 1. 🔐 Local Authentication & Role-Based Access (RBAC)
- **JWT-Based Authentication**: Secure registration and sign-in using bcrypt password hashing and 7-day JWT tokens stored in `localStorage` and `Cookies`.
- **Role-Based Permissions**: Supports standard `user` and `admin` roles.
- **Profile Management**: Update user profile name, avatar, and password directly.
- **Pre-Seeded Admin Account**: Automatically initializes a default administrator on first backend launch for instant access to admin controls.

### 2. 👑 Admin Dashboard (`/admin`)
- **User Management**: View all registered users with metrics (total users, total admins, total books).
- **Search & Filters**: Filter users by plan (`Free`, `Standard`, `Pro`) or role (`Admin`, `User`) and search by name/email in real time.
- **Role Elevation**: Easily promote users to `admin` or demote administrators to standard `user`.
- **Admin Provisioning**: Create new administrators or users directly through the Admin UI.
- **Book Inspector**: View and inspect any user's uploaded books, file sizes, extracted segments, and PDFs.
- **Cascade Deletion**: Delete users along with automatic cascade cleanup of all associated books, parsed segments, voice sessions, and payment records.

### 3. 💳 Subscriptions & Razorpay Monetization
- **Tiered Pricing Plans (INR)**:
  - **Free Reader** (₹0 / forever): 1 personal book, 5 voice sessions/mo, 5 min/session.
  - **Standard Scholar** (₹499 / mo): 10 personal books, 100 voice sessions/mo, 15 min/session, full transcript history, all 5 ElevenLabs AI personas.
  - **Pro Bibliophile** (₹999 / mo): 100 personal books, unlimited voice sessions, 60 min/session, priority streaming, full conversation history.
- **Razorpay Payment Gateway**: Integrated checkout flow with server-side order generation and cryptographic signature verification.
- **Server-Side Quota Enforcement**: Prevents uploads and voice sessions from exceeding active tier limits.
- **Payment History**: In-app transaction logs tracking completed subscription orders and invoice details.

### 4. 🎙️ Interactive AI Voice Conversations
- **Vapi WebRTC Integration**: Ultra-low latency real-time voice streaming with interruption handling.
- **ElevenLabs AI Personas**: 5 distinct voice options (Rachel, Dave, Daniel, Chris, Sarah) with dynamic audio preview streaming.
- **Context-Aware Book Search Webhook**: Vapi calls `/api/vapi/search-book` during calls to query MongoDB `$text` search and regex pattern matching across parsed book segments to feed accurate excerpts into the LLM context.
- **Live Transcripts & History**: Persists complete conversation logs, message turns, and cumulative voice duration per book.

### 5. 📖 PDF Parsing & Library Management
- **In-Browser PDF Parsing**: Client-side text extraction using `pdfjs-dist` into chunked segments with page numbers and word counts.
- **Cover Image Generation & Upload**: Custom book cover selection or auto-generated previews.
- **Multi-Tab Library Browsing**: Switch seamlessly between public library books and personal uploads ("My Library").
- **Book Deletion**: Full deletion of books, uploaded PDF assets, parsed segments, and voice sessions.

---

## 🚀 Quick Start

### 1. Prerequisites
- **Node.js**: `v18+` or `v20+`
- **MongoDB**: Local MongoDB instance or MongoDB Atlas connection URI
- **Vapi Account**: API Key & Assistant ID from [vapi.ai](https://vapi.ai)
- **Razorpay Account** (Optional for testing payments): Key ID & Key Secret from [razorpay.com](https://razorpay.com)

---

### 2. Install Dependencies
```bash
# 1. Install root tooling
npm install

# 2. Install backend dependencies
cd backend && npm install && cd ..

# 3. Install frontend dependencies
cd frontend && npm install && cd ..
```

---

### 3. Configure Environment Variables

#### Backend (`backend/.env`):
Create `backend/.env` based on `backend/.env.example`:
```env
PORT=5000
NODE_ENV=development
FRONTEND_URL=http://localhost:3000

# MongoDB Connection
MONGODB_URI=mongodb+srv://<username>:<password>@cluster0.mongodb.net/bookified?retryWrites=true&w=majority

# JWT Authentication
JWT_SECRET=your_super_secret_jwt_key_here
JWT_EXPIRES_IN=7d

# Vapi Configuration
VAPI_API_KEY=your_vapi_api_key
ASSISTANT_ID=your_vapi_assistant_id
VAPI_SERVER_SECRET=

# ElevenLabs Voice API
ELEVENLABS_API_KEY=your_elevenlabs_api_key

# Razorpay Payments (Optional in development)
RAZORPAY_KEY_ID=rzp_test_your_key_id
RAZORPAY_KEY_SECRET=your_razorpay_secret
RAZORPAY_CURRENCY=INR
```

#### Frontend (`frontend/.env.local`):
Create `frontend/.env.local` based on `frontend/.env.example`:
```env
NEXT_PUBLIC_API_URL=http://localhost:5000/api
NEXT_PUBLIC_BACKEND_URL=http://localhost:5000
NEXT_PUBLIC_BASE_URL=http://localhost:3000
NEXT_PUBLIC_VAPI_API_KEY=your_vapi_api_key
NEXT_PUBLIC_ASSISTANT_ID=your_vapi_assistant_id
```

---

### 4. Run Development Servers

From the root directory, start both the backend and frontend simultaneously:
```bash
npm run dev
```

Or run each service individually:
```bash
# Start backend (http://localhost:5000)
npm run dev:backend

# Start frontend (http://localhost:3000)
npm run dev:frontend
```

---

### 5. Build for Production

```bash
# Build both services
npm run build

# Start both services
npm run start
```

---

## 🔑 Default Administrator Credentials

On initial backend server startup, an administrator account is automatically provisioned:

| Field | Default Value |
| :--- | :--- |
| **Username** | `admin` |
| **Email** | `admin@bookified.com` |
| **Password** | `admin1234` |
| **Role** | `admin` |
| **Plan** | `Pro Bibliophile` |

Sign in with these credentials to access the **Admin Panel** at `http://localhost:3000/admin`.

---

## 📡 REST API Reference

### 🔐 Authentication (`/api/auth`)
| Method | Endpoint | Description | Access |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Register a new user account | Public |
| `POST` | `/api/auth/login` | Log in with email and password | Public |
| `GET` | `/api/auth/me` | Fetch authenticated user profile & subscription usage | Bearer Token |
| `PUT` | `/api/auth/profile` | Update profile name, avatar, or password | Bearer Token |

### 👑 Admin Management (`/api/admin`)
| Method | Endpoint | Description | Access |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/admin/users` | List all registered users with metrics & book counts | Admin Only |
| `POST` | `/api/admin/users` | Create a new administrator or user | Admin Only |
| `PATCH` | `/api/admin/users/:id/role` | Update user role (`user` ⇄ `admin`) | Admin Only |
| `DELETE` | `/api/admin/users/:id` | Cascade delete user and all associated data | Admin Only |

### 💳 Subscriptions & Payments (`/api/subscriptions`)
| Method | Endpoint | Description | Access |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/subscriptions/plans` | Fetch available subscription plans and limits | Public / Optional |
| `GET` | `/api/subscriptions/current` | Get current user plan, usage quotas & limits | Bearer Token |
| `POST` | `/api/subscriptions/create-order` | Create a Razorpay payment order | Bearer Token |
| `POST` | `/api/subscriptions/verify-payment` | Verify Razorpay payment signature & activate plan | Bearer Token |
| `GET` | `/api/subscriptions/payments` | Get user payment transaction history | Bearer Token |
| `POST` | `/api/subscriptions/update-plan` | Switch/update subscription plan | Bearer Token |
| `POST` | `/api/subscriptions/cancel` | Cancel subscription (revert to Free plan) | Bearer Token |

### 📚 Books (`/api/books`)
| Method | Endpoint | Description | Access |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/books` | List books (supports `?search=...`) | Public / Optional |
| `GET` | `/api/books/my-books` | List authenticated user's uploaded books | Bearer Token |
| `GET` | `/api/books/check-exists` | Check if a book title already exists (`?title=...`) | Public / Optional |
| `GET` | `/api/books/:slug` | Get single book details and info | Public / Optional |
| `POST` | `/api/books` | Create a new book record (enforces plan quota) | Bearer Token |
| `POST` | `/api/books/:id/segments` | Save extracted PDF text segments to MongoDB | Bearer Token |
| `GET` | `/api/books/:id/search` | Search inside book segments (`?q=...`) | Public / Optional |
| `DELETE` | `/api/books/:id` | Delete book, segments, and voice sessions | Bearer Token |

### 🎙️ Voice Sessions (`/api/sessions`)
| Method | Endpoint | Description | Access |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/sessions/start` | Start a voice session (enforces monthly limits) | Bearer Token |
| `PUT` | `/api/sessions/:id/messages` | Update live session duration & conversation messages | Bearer Token |
| `POST` | `/api/sessions/:id/end` | End voice session and record total duration | Bearer Token |
| `GET` | `/api/sessions/book/:bookId` | Retrieve conversation history for a book | Bearer Token |

### 🤖 Vapi & Voice (`/api/vapi` & `/api/voice`)
| Method | Endpoint | Description | Access |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/vapi/config` | Retrieve Vapi assistant & voice configurations | Public / Optional |
| `POST` | `/api/vapi/search-book` | Vapi tool call webhook for book content retrieval | Public (Vapi) |
| `GET` | `/api/voice/preview` | Stream audio preview MP3 for voice (`?voice=...`) | Public |

### 📁 Uploads (`/api/upload`)
| Method | Endpoint | Description | Access |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/upload` | Upload PDF file or book cover image (Multer) | Bearer Token |

---

## 🛠️ Tech Stack

- **Frontend**: [Next.js 16](https://nextjs.org/) (App Router), [React 19](https://react.dev/), [Tailwind CSS](https://tailwindcss.com/), [Radix UI](https://www.radix-ui.com/), [Lucide React](https://lucide.dev/), [Sonner](https://sonner.emilkowal.ski/), [PDF.js](https://mozilla.github.io/pdf.js/)
- **Backend**: [Node.js](https://nodejs.org/), [Express](https://expressjs.com/), [TypeScript](https://www.typescriptlang.org/), [Mongoose](https://mongoosejs.com/), [Multer](https://github.com/expressjs/multer)
- **Database**: [MongoDB](https://www.mongodb.com/) (Full-text index & regex search for book segments)
- **Voice & AI**: [Vapi](https://vapi.ai/) (WebRTC real-time agent), [ElevenLabs](https://elevenlabs.io/) (voice synthesis personas)
- **Payments**: [Razorpay](https://razorpay.com/) (Subscription orders, verification, and payment logs)
- **Authentication**: JWT (JSON Web Tokens) with `bcryptjs` encryption
