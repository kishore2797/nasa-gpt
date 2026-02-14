# 🔍 NASA-GPT / Earth Copilot

> **NASA-inspired** AI-powered search for NASA Technical Reports and Earth Science data. Natural language queries—find papers, datasets, and discoveries across NASA's vast archives.

[![NASA](https://img.shields.io/badge/NASA-Inspired-0B3D91?style=flat-square)](https://www.nasa.gov)
[![Full Stack](https://img.shields.io/badge/Full%20Stack-React%20%2B%20Node.js-61DAFB?style=flat-square)](https://react.dev)

---

## 📋 Table of Contents

- [Overview](#-overview)
- [Project Structure](#-project-structure)
- [Quick Start](#-quick-start)
- [Implementation](#-implementation)
- [API Reference](#-api-reference)
- [Features](#-features)
- [User Stories](#-user-stories)
- [Tech Stack](#-tech-stack)
- [License](#-license)

---

## 🌟 Overview

**NASA-GPT** and **Earth Copilot** help researchers navigate NASA's Technical Reports Server and Earth observation data (100+ PB) using natural language. Ask questions—get relevant documents and data pointers.

| Component | Description |
|-----------|-------------|
| 🖥️ **Web Dashboard** | Search bar, results with relevance |
| ⚡ **REST API** | Semantic search over sample documents |

### 🎯 Core Capabilities

- 📚 **Technical Reports** – Search NTRS with natural language
- 🌍 **Earth Science** – Discover satellite data by location, time, variable
- 🎯 **Semantic Search** – Meaning-based, not just keywords
- 📊 **Relevance Ranking** – Results sorted by match quality

---

## 📁 Project Structure

```
nasa-gpt/
├── 📄 README.md
├── 📄 USER_STORY.md
├── 📄 package.json
├── 📂 backend/
│   ├── server.js
│   ├── routes/nasagpt.js
│   └── data/nasagpt.js      # Sample docs, search logic
└── 📂 frontend/
    └── src/App.jsx          # Search UI, results
```

---

## 🚀 Quick Start

### 📌 Prerequisites

- **Node.js** 18+

### 1️⃣ Install

```bash
cd nasa-gpt
npm run install:all
```

### 2️⃣ Start Backend

```bash
npm run backend
```

✅ API at **http://localhost:3010**

### 3️⃣ Start Frontend

```bash
npm run frontend
```

✅ Dashboard at **http://localhost:5182**

### 4️⃣ Use

| Action | Result |
|--------|--------|
| 🔍 **Search** | Type query (e.g. "Mars rover", "PIXL", "climate") → see results |

---

## ⚙️ Implementation

### 🔧 Backend

| File | Purpose |
|------|---------|
| `data/nasagpt.js` | Sample NTRS/Earth docs, search (title/type match) |
| `routes/nasagpt.js` | `POST /search`, `GET /history` |

### 🎨 Frontend

- **Search input** – Natural language query
- **Results** – Title, ID, type, year, relevance %

---

## 📡 API Reference

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/nasagpt/search` | Search (body: `{ query }`) |
| `GET` | `/api/nasagpt/history` | Query history |

---

## ✨ Features

| Feature | Status |
|---------|--------|
| Natural language search | ✅ |
| Technical reports (sample) | ✅ |
| Earth science (sample) | ✅ |
| Relevance ranking | ✅ |
| Search history | ✅ |

---

## 📖 User Stories

See [USER_STORY.md](./USER_STORY.md) for NTRS search, Earth Copilot, and dashboard requirements.

---

## 🛠 Tech Stack

| Layer | Technology |
|-------|------------|
| Frontend | React 18, Vite |
| Backend | Node.js, Express |

---

## 📜 License

Educational project inspired by NASA-GPT and Earth Copilot. Not affiliated with NASA.
