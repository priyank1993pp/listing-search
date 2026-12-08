# Listing Search

**GitHub:** https://github.com/priyank1993pp/listing-search
**Frontend:** https://priyank1993pp.github.io/listing-search/
**Backend:** https://listing-search-backend.onrender.com

A full-stack property listing search application built with **Spring Boot 3.4 / Java 21** and **React 19 / TypeScript / Vite**.

---

## Table of Contents

1. [Architecture](#architecture)
2. [Getting Started](#getting-started)
3. [API Reference](#api-reference)
4. [Ranking & Scoring Logic](#ranking--scoring-logic)
5. [Duplicate Detection](#duplicate-detection)
6. [Sorting](#sorting)
7. [Testing](#testing)
8. [Design Decisions & Trade-offs](#design-decisions--trade-offs)

---

## Architecture

```
┌──────────────────────────────────────────────────────────┐
│  Browser  :5173  (React / Vite)                          │
│  ┌────────────────────────────────────────────────────┐  │
│  │  SearchForm  →  ResultsList  →  Pagination         │  │
│  └───────────────────┬────────────────────────────────┘  │
│                      │  GET /api/search?…                 │
└──────────────────────┼───────────────────────────────────┘
                       │  Vite dev-proxy  (→ :8080)
┌──────────────────────┼───────────────────────────────────┐
│  Spring Boot  :8080  │                                   │
│  ┌───────────────────▼────────────────────────────────┐  │
│  │  SearchController  →  ListingService               │  │
│  │                                                    │  │
│  │  Pipeline: filter → score → sort → dedup → page   │  │
│  └───────────────────────────────────────────────────-┘  │
│  In-memory data loaded from  data/sample_listings.json   │
└──────────────────────────────────────────────────────────┘
```

**Backend** — Spring Boot REST API, plain Java with no external dependencies beyond Spring Web and Jackson.

**Frontend** — React SPA with live (debounced) search; every filter change triggers a new API call automatically after 450 ms of idle time.

---

## Getting Started

### Prerequisites

| Tool    | Version |
|---------|---------|
| Java    | 21      |
| Maven   | 3.8+    |
| Node.js | 18+     |
| npm     | 9+      |

### Backend

```bash
export PATH=/opt/homebrew/opt/openjdk@21/bin:$PATH
export JAVA_HOME=/opt/homebrew/opt/openjdk@21

cd backend
mvn spring-boot:run
```

API available at `http://localhost:8080/api/search`

To run as a background process (e.g. from project root):

```bash
/opt/homebrew/opt/openjdk@21/bin/java \
  -jar backend/target/listing-search-0.0.1-SNAPSHOT.jar \
  > /tmp/backend.log 2>&1 &
```

### Frontend

```bash
cd frontend
npm install
npm run dev
```

UI available at `http://localhost:5173`

> The Vite dev server proxies `/api/*` requests to `http://localhost:8080`, so no CORS configuration is needed during development.

---

## API Reference

### `GET /api/search`

All parameters are optional unless noted.

| Parameter      | Type    | Default    | Description                                                  |
|----------------|---------|------------|--------------------------------------------------------------|
| `minPrice`     | number  | —          | Minimum listing price (inclusive)                            |
| `maxPrice`     | number  | —          | Maximum listing price (inclusive)                            |
| `minBedrooms`  | integer | —          | Minimum bedroom count (inclusive)                            |
| `city`         | string  | —          | Exact city match (case-insensitive)                          |
| `keyword`      | string  | —          | Substring match against `description` (case-insensitive)    |
| `targetBudget` | number  | —          | Buyer's budget — used as primary ranking signal (see below)  |
| `sortBy`       | string  | `relevance`| Sort order (see [Sorting](#sorting))                         |
| `page`         | integer | `1`        | 1-based page number                                          |
| `pageSize`     | integer | `10`       | Results per page (must be > 0)                               |

#### Validation errors (HTTP 400)

| Condition              | Message                                    |
|------------------------|--------------------------------------------|
| `minPrice > maxPrice`  | `minPrice cannot be greater than maxPrice` |
| `pageSize <= 0`        | `pageSize must be greater than 0`          |
| `page < 1`             | `page must be at least 1`                  |
| invalid `sortBy` value | `sortBy must be one of: …`                 |

#### Response

```json
{
  "results": [
    {
      "id": "MLS_A_001",
      "source": "MLS_A",
      "address": "123 Oak Street",
      "city": "Springfield",
      "state": "IL",
      "zip": "62701",
      "price": 450000,
      "bedrooms": 3,
      "bathrooms": 2.0,
      "sqft": 1800,
      "latitude": 39.7817,
      "longitude": -89.6501,
      "listedDate": "2024-11-15",
      "status": "active",
      "description": "Charming 3-bed home...",
      "relevanceScore": 0.847,
      "duplicates": []
    }
  ],
  "totalCount": 7,
  "page": 1,
  "pageSize": 10,
  "totalPages": 1
}
```

---

## Ranking & Scoring Logic

Every listing in the filtered result set receives a `relevanceScore` in `[0.0, 1.0]`, rounded to 3 decimal places.

### 1. Recency score (always computed)

Recency is computed **relative to the filtered set**, not globally:

```
recencyScore = (maxDaysAgo − daysAgoForThisListing) / (maxDaysAgo − minDaysAgo)
```

- `1.0` → most recently listed item in the result set
- `0.0` → oldest item in the result set
- `1.0` for all items when every listing shares the same `listedDate` (zero range, no discrimination)

**Why relative?**
Normalising within the filtered set means the score always uses the full `[0, 1]` range regardless of how old or new the listings are in absolute terms. A buyer filtering for a niche city still gets meaningful recency ordering within those results.

### 2. Budget score (only when `targetBudget` is provided)

```
budgetScore = max(0.0,  1 − |price − targetBudget| / targetBudget)
```

| Price vs. budget          | Score |
|---------------------------|-------|
| `price == targetBudget`   | 1.0   |
| `price == 0`              | 0.0   |
| `price == 2 × budget`     | 0.0   |
| midpoint between 0 and 2× | 0.5   |

**Why linear?**
A linear formula is intuitive and self-normalising. A buyer whose budget is $500 k values a $450 k listing roughly as much as a $550 k one — the formula reflects that symmetry. Non-linear alternatives (e.g. quadratic) would penalise slight deviations too harshly and are harder to explain.

**Why normalise by `targetBudget`?**
Dividing by the budget makes the formula price-range agnostic. A $10 k deviation matters more for a $100 k budget than a $1 M budget, and the formula captures that automatically.

### 3. Combined / final score

| Condition              | Formula                                   | Rationale |
|------------------------|-------------------------------------------|-----------|
| `targetBudget` given   | `0.6 × budgetScore + 0.4 × recencyScore` | Budget fit is the primary signal for a buyer; recency is a secondary quality signal |
| No `targetBudget`      | `recencyScore`                            | Without a price anchor there is no meaningful budget signal — recency alone ranks results |

**Why 60 / 40?**
Budget proximity is typically the first filter a buyer applies ("can I afford it?"), so it deserves more weight. Recency is valuable because fresher listings are more likely to still be available and reflect current market conditions. A 60/40 split keeps both signals meaningful without either dominating.

---

## Duplicate Detection

Listings from different sources (MLS_A, MLS_B, Zillow, Redfin…) can describe the same physical property. Deduplication runs **after sorting and before pagination** so sort order is preserved.

### Key = GPS coordinates (4 decimal places)

```java
String key = String.format("%.4f|%.4f", latitude, longitude);
```

**Why GPS?**
GPS coordinates are unambiguous. Address strings vary wildly across data sources — abbreviations, typos, suite formats — making reliable string-matching fragile. At 4 decimal places (~11 m precision), two entries sharing the same rounded coordinates are almost certainly the same property.

### Primary vs. duplicate

The **most recently listed** entry becomes the primary result; older entries are attached as `duplicates`.

**Why newer = primary?**
The most recent listing is most likely to reflect the current asking price, photos, and status. Older entries may have stale prices or have already been pulled by one source.

### Order preservation

Deduplication uses a `LinkedHashMap` keyed by GPS. When a newer entry for an existing key is encountered mid-iteration, it *replaces* the existing primary at the same map position — preserving the sort order that was established before dedup.

---

## Sorting

The `sortBy` parameter accepts the following values:

| Value           | Behaviour                              |
|-----------------|----------------------------------------|
| `relevance`     | Relevance score descending (default)   |
| `price_asc`     | Price low → high                       |
| `price_desc`    | Price high → low                       |
| `newest`        | `listedDate` newest first              |
| `oldest`        | `listedDate` oldest first              |
| `bedrooms_desc` | Most bedrooms first                    |
| `sqft_desc`     | Largest square footage first           |

Sorting is applied **before deduplication**, so the order of primaries in the final result reflects the chosen sort. When a newer duplicate appears later in a sorted list, it is still promoted to primary (and placed at the original position of the first-seen entry for that GPS key).

---

## Testing

```bash
cd backend
mvn test
```

**33 unit tests** in `ListingServiceTest`, exercising the service layer directly (no HTTP overhead):

| Category           | Tests |
|--------------------|-------|
| Filtering          | 7     |
| Pagination         | 5     |
| Input validation   | 4     |
| Scoring            | 7     |
| Sorting            | 5     |
| Duplicate detection| 5     |

Key test scenarios:

- Exact budget match scores 1.0 on budget dimension
- Budget score clamps to 0.0 (never negative)
- All `relevanceScore` values stay within `[0.0, 1.0]`
- Newer `listedDate` is always promoted to primary regardless of sort order
- Multiple duplicates at the same GPS key are all correctly attached
- Out-of-bounds page returns empty results (no exception)

---

## Design Decisions & Trade-offs

| Area | Decision | Why |
|------|----------|-----|
| **Data store** | In-memory `List<Listing>` loaded from JSON at startup | Simplest possible data layer for a fixed sample dataset; a production system would use PostgreSQL with full-text search or Elasticsearch |
| **Scoring** | Pure Java, no ML | Deterministic, testable, no inference latency; the formula is easy to explain to a non-technical stakeholder |
| **Recency normalisation** | Relative to filtered set | Ensures `[0, 1]` range is always fully utilised; makes recency meaningful even in narrow filters |
| **Duplicate key** | GPS (lat/lon 4 dp) only | More reliable than address string matching across data sources; 4 dp ≈ 11 m precision is sufficient to identify the same property |
| **Dedup timing** | After sort, before page | Preserves sort order in final results; avoids showing half a page of duplicates then a sudden jump |
| **City filter** | Exact, case-insensitive | Partial city matches (e.g. "Spring" → "Springfield") require more logic than the scope warrants; `keyword` covers free-text needs |
| **Live search** | 450 ms debounce | Balances responsiveness against API call volume; immediate on first load |
| **Frontend state** | Simple `useState` + `useEffect` | No global state library needed for a single-page search form; avoids unnecessary complexity |
