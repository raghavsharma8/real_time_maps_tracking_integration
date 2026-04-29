# Phase 1: Real-Time Delivery Tracking Architecture Plan

## 1. Overview

This document defines the production-ready architecture and implementation plan for a low-cost real-time delivery tracking system built with:

- React Native CLI
- Supabase Postgres
- Supabase Realtime
- `react-native-maps`
- Device GPS

The goal is to provide a Swiggy/Zomato-style live tracking experience without using any paid Google APIs. The system will rely on periodic GPS updates from the delivery app, lightweight realtime updates through Supabase, and a short simulated route trail using the latest 5 coordinates plus the destination.

## 2. System Architecture

### Core Components

1. Delivery Boy App
   - Runs on the rider device.
   - Collects GPS coordinates at controlled intervals.
   - Maintains an in-memory rolling buffer of the last 5 coordinates.
   - Pushes tracking updates to Supabase using upsert semantics per `order_id`.

2. Customer App
   - Opens tracking screen for a specific order.
   - Subscribes to realtime changes for that order.
   - Renders rider marker, destination marker, and polyline from the recent path buffer.
   - Detects stale updates and shows degraded tracking state if needed.

3. Supabase Backend
   - Stores only the latest tracking snapshot per order.
   - Broadcasts row changes through Realtime.
   - Enforces Row Level Security so only authorized delivery users can update and only authorized customers can read.

### Textual Realtime Data Flow Diagram

1. Order is created in business system with `order_id`, assigned delivery user, and destination.
2. Delivery app starts tracking when rider begins the order.
3. Device GPS produces a new location sample.
4. App validates movement and throttling rules.
5. App updates local rolling path buffer to keep only last 5 points.
6. App upserts one row in `tracking` for the active `order_id`.
7. Supabase stores the latest snapshot and emits row change through Realtime.
8. Customer app subscribed to that `order_id` receives the update.
9. Customer map updates marker position and redraws polyline using `path + destination`.
10. When order completes, tracking is stopped and subscription is removed.

## 3. Tech Stack Justification

### Why Supabase Realtime

- Near-zero cost entry point compared with many managed realtime stacks.
- Postgres gives durable storage and flexible querying without adding a separate database layer.
- Realtime subscriptions on table changes are enough for this use case because tracking is snapshot-oriented, not event-history heavy.
- Auth, RLS, and database are in one platform, which reduces operational complexity.
- Upsert-based writes fit naturally with “one active row per order” tracking.

### Why Not Firebase

- Firebase Realtime Database and Firestore work well, but Supabase is a better fit when we want relational structure, SQL visibility, and stronger cost control around a simple single-row-per-order model.
- Postgres plus RLS gives more transparent access control and easier future reporting.
- Firebase often leads teams into more document duplication and client-side rule complexity for multi-role tracking systems.
- Supabase lets us keep the tracking model compact and relational from day one.

### Cost Optimization Decisions

- Store only the latest state, not full trip history.
- Keep `path` limited to 5 points.
- Use one row per active order.
- Write only when time and movement thresholds are met.
- Subscribe only on the active order tracking screen.
- Avoid server-side routing, ETA computation, and paid map services.

## 4. Database Design

### Table: `tracking`

This table holds the current live snapshot for each order.

| Column | Type | Purpose |
|---|---|---|
| `order_id` | text or uuid | Unique order reference |
| `current_location` | jsonb | Current rider coordinate and optional metadata |
| `path` | jsonb | Rolling array of the last 5 coordinates |
| `destination` | jsonb | Delivery destination coordinate |
| `updated_at` | timestamptz | Last successful tracking update time |

### Recommended Payload Shape

- `current_location`
  - latitude
  - longitude
  - accuracy
  - heading if available
  - speed if available

- `path`
  - array of objects containing latitude, longitude, and timestamp
  - maximum 5 entries

- `destination`
  - latitude
  - longitude

### Key Constraints

- `order_id` should be unique.
- Only one tracking row should exist for each active order.
- `path` length should be constrained in app logic and optionally validated in database logic later if needed.

### Indexing Strategy

- Primary unique index on `order_id`.
- Secondary index on `updated_at` for stale-record cleanup and operational monitoring.
- No geospatial index is needed initially because the app reads by `order_id`, not by radius search.

### RLS Policy Strategy

1. Delivery update policy
   - Allow update or insert only if the authenticated delivery user is assigned to that order.

2. Customer read policy
   - Allow select only if the authenticated customer owns the order being viewed.

3. Service role policy
   - Allow backend admin workflows to manage records when needed.

4. No public access
   - Anonymous users should not read or write tracking rows.

## 5. Real-Time Flow Design

### Delivery App Update Flow

1. Rider opens active delivery screen.
2. App requests location permission.
3. App starts foreground tracking loop.
4. Each location sample is checked against:
   - minimum time interval
   - minimum distance movement
   - acceptable accuracy threshold
5. If valid, app:
   - updates local current position
   - appends point to rolling buffer
   - trims buffer to 5 points
   - upserts tracking row

### Customer Subscription Flow

1. Customer opens order tracking screen.
2. App fetches the current tracking snapshot once.
3. App subscribes to realtime changes for that order.
4. On each update:
   - update marker position
   - update path polyline
   - refresh stale timer
5. On screen exit or order completion:
   - unsubscribe immediately

### Event Lifecycle

1. Order assigned
2. Tracking row initialized
3. Repeated live updates during transit
4. Final update on arrival or completion
5. Tracking stops
6. Row can be retained temporarily for recent visibility or removed by cleanup policy

## 6. Location Tracking Strategy

### GPS Polling

- Foreground interval target: every 8 to 12 seconds
- Write interval target: every 10 to 15 seconds, only when movement threshold is met

This balance is accurate enough for live tracking while staying inexpensive and battery-conscious.

### `distanceFilter` Strategy

- Recommended movement threshold: 20 to 30 meters
- Do not write if rider remains effectively stationary unless a keepalive threshold is reached

### Battery Optimization

- Track only during active delivery, never globally.
- Use high accuracy only while order is active.
- Suppress writes when the location change is negligible.
- Pause tracking when order is delivered or canceled.
- Prefer controlled polling plus movement gating over extremely frequent updates.

## 7. Path Buffer Strategy

### Rolling Buffer Rules

- Buffer size fixed at 5 coordinates.
- New valid point is appended to the array.
- If buffer size exceeds 5, remove the oldest point.
- No full travel history is stored in this table.

### Why This Works

- Keeps payload tiny.
- Produces a short motion trail that visually suggests route progress.
- Avoids explosive write and storage costs.
- Simplifies rendering and realtime payload size.

### Overwrite Logic

- Each upsert replaces the row with:
  - new `current_location`
  - trimmed `path`
  - unchanged `destination`
  - fresh `updated_at`

## 8. Map Rendering Strategy

### Markers

- Rider marker uses `current_location`.
- Destination marker uses `destination`.

### Polyline

- Polyline points should be built from:
  - last 5 path coordinates
  - destination appended as final point

This does not represent true road routing. It represents a lightweight visual direction trail.

### Marker Movement

- Customer app should animate the rider marker from previous coordinate to next coordinate.
- Updates should be smoothed visually between realtime events to reduce jumpiness.

### Smoothing / Interpolation Approach

- Keep the realtime source of truth as discrete points from Supabase.
- Interpolate marker position on the client between previous and new coordinates over a short duration.
- Do not fabricate many extra polyline points, because that adds complexity without improving accuracy meaningfully.
- Use heading when available to make motion feel more natural.

## 9. Cost Optimization Plan

### Reduce Supabase Writes

- Write only when both time and distance thresholds are satisfied.
- Skip low-accuracy GPS samples.
- Avoid duplicate writes for nearly identical coordinates.
- Stop updates immediately when tracking session ends.

### Reduce Realtime Subscriptions

- Subscribe only while customer tracking screen is open.
- Subscribe only for the specific `order_id`.
- Remove subscription on unmount, logout, or completion.

### Avoid Heavy Queries

- Use direct fetch by `order_id`.
- Avoid list polling.
- Avoid historical analytics in the live tracking table.

### Payload Minimization

- Keep only 5 path points.
- Keep JSON payload flat and compact.
- Do not attach unnecessary metadata to each update.

## 10. Edge Case Handling

### Network Loss on Delivery App

- Keep latest unsent state in memory.
- Retry next valid cycle when connectivity returns.
- Optionally cache the most recent pending update locally if we want better resilience in Phase 2.

### Network Loss on Customer App

- Keep rendering last known map state.
- Show “live update paused” or equivalent stale state after timeout.
- Reconnect subscription automatically.

### App Background Mode

- Baseline low-cost approach:
  - prioritize reliable foreground tracking first
  - support short background continuity only if native permission flow is acceptable
- Background tracking increases OS complexity, battery use, and review requirements, so it should be implemented carefully and explicitly scoped.

### GPS Failure

- Ignore poor-accuracy samples.
- Surface permission-denied and GPS-disabled states clearly.
- Keep last valid location until new usable sample arrives.

### Stale Location Handling

- Customer app should treat data as stale if `updated_at` exceeds a threshold such as 30 to 45 seconds.
- UI should distinguish:
  - live
  - delayed
  - unavailable

## 11. Security Plan

### Auth Assumptions

- Delivery users authenticate with their own rider account.
- Customers authenticate with their own customer account.
- Orders are linked to both delivery assignee and customer owner in the broader data model.

### RLS Enforcement

- Delivery users can insert or update only rows for orders assigned to them.
- Customers can read only rows for their own orders.
- Deletion should be restricted to backend or tightly controlled operational roles.

### Prevent Unauthorized Updates

- Never trust `order_id` alone from client.
- Validate order ownership or assignment through RLS against the authenticated user.
- Keep service-role keys out of the mobile app.
- Mobile app should use only anon key plus authenticated session.

## 12. Scalability Plan

### Multiple Orders

- Initial mobile flow should support one actively tracked order per rider session.
- Database design still supports multiple concurrent active orders globally because each order has its own row.

### Concurrent Users

- This model scales reasonably for small to medium workloads because:
  - writes are throttled
  - reads are single-order scoped
  - realtime fanout is limited to viewers of that order

### Future Upgrades

- Add dedicated `orders` table linkage for stronger relational policies.
- Move cleanup to scheduled jobs for completed or stale tracking rows.
- Add trip-history archival table if operations later need playback.
- Introduce geospatial types and routing only if the product later justifies added complexity or cost.

## 13. Limitations and Tradeoffs

### No Road Routing

- Polyline is only an approximate visual trail.
- It will draw straight-line segments between recent rider points and destination.
- It will not match roads, turns, or actual route geometry.

### No Accurate ETA

- Without Directions or Distance Matrix APIs, ETA cannot be trusted at a production commerce level.
- A rough heuristic ETA could be added later, but it should be labeled as approximate.

### Background Tracking Tradeoff

- Strong background reliability usually requires more native setup and user permissions.
- For near-zero cost and implementation simplicity, the first release should optimize foreground live tracking and controlled background behavior.

### Tracking Precision Tradeoff

- Lower write frequency saves money and battery but introduces some movement lag.
- This is acceptable for a lightweight live-view feature, but not for fleet-grade telematics.

## 14. Phase 2 Implementation Plan

### Step 1: Project Setup

- Add required libraries:
  - `react-native-maps`
  - Supabase client
  - geolocation package
- Configure Android and iOS permissions for location and maps.
- Replace starter screen with role-based tracking demo flow.

### Step 2: Supabase Setup

- Create `tracking` table.
- Enable unique order snapshot model.
- Enable RLS and realtime on the table.

### Step 3: Delivery Boy Module

- Build location service.
- Add rolling 5-point path buffer utility.
- Add throttled upsert flow for active order tracking.
- Add background handling strategy within the chosen scope.

### Step 4: Customer Module

- Fetch initial tracking snapshot.
- Subscribe to realtime changes for a single order.
- Render map, rider marker, destination marker, and simulated polyline.

### Step 5: Smooth Animation

- Animate marker between updates.
- Keep path redraw efficient and visually stable.

### Step 6: Performance Optimization

- Debounce duplicate updates.
- Keep map state minimal.
- Reduce rerenders around realtime payload changes.

### Step 7: Error Handling

- Handle permission denial, GPS off, stale data, and retry flow.
- Support reconnect behavior for realtime subscriptions.

### Step 8: Clean Architecture

- Organize by modules:
  - screens
  - services
  - hooks
  - config
  - utils
  - types
- Keep delivery tracking logic isolated from UI rendering.

## 15. Recommended Implementation Assumptions

- One rider tracks one active order at a time in the first version.
- Destination is already known when tracking starts.
- Authentication exists or will be stubbed in a simple role-based way for initial development.
- We will optimize first for Android because delivery workflows commonly start there, while still keeping iOS-compatible architecture.

## 16. Approval Gate

Do you approve this plan so I can start implementation?
