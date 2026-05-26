# Presence System

Presence is implemented using:
- session lease expiration,
- periodic lease renewal,
- realtime presence events.

A user is considered online while at least one active session lease exists.

Presence events are used for low-latency updates.
Session leases are the authoritative source of truth.

This design ensures presence correctness even when:
- disconnect handlers are not executed,
- websocket connections terminate unexpectedly,
- servers crash,
- realtime events are missed,
- clients reconnect after presence events were already emitted.

# Constants

```ts
ONLINE_HEARTBEAT_MS
ONLINE_LEASE_MS
```

`ONLINE_LEASE_MS` must always be greater than `ONLINE_HEARTBEAT_MS`.

# Session Lease

Each session stores:

```ts
Session.onlineUntil
```

The value represents the expiration timestamp of the session presence lease.

A session is active while:

```ts
Session.onlineUntil > now()
```

A user is online while any session remains active.

# Connect

When a session connects:

1. The session lease is extended:

```ts
Session.onlineUntil = now() + ONLINE_LEASE_MS
```

2. A realtime presence event is emitted:

```ts
PUB user.presence true
```

The lease update guarantees that clients connecting after the realtime event can still resolve correct presence state immediately.

# Heartbeat

Every `ONLINE_HEARTBEAT_MS` the session lease is renewed:

```ts
Session.onlineUntil = now() + ONLINE_LEASE_MS
```

Heartbeat renewal maintains the active presence lease while the connection remains alive.

# Disconnect

When a session disconnects:

1. The session lease is expired immediately:

```ts
Session.onlineUntil = now()
```

2. If no active session leases remain for the user:

```ts
PUB user.presence false
```

Immediate lease expiration allows presence to update without waiting for natural lease timeout.

# Presence Resolution

Realtime presence events are not treated as authoritative state.

Current presence is always derived from active session leases.

This guarantees correct behavior when:
- realtime events are missed,
- subscriptions are created after an event was emitted,
- clients reconnect,
- server-side disconnect logic does not execute.

# Grace Window

Presence remains valid until the session lease expires naturally.

This creates a recovery window that tolerates:
- temporary network interruption,
- delayed heartbeat execution,
- abrupt process termination,
- missing disconnect events.

If a session disappears unexpectedly, presence automatically converges once the lease expires.

# Initial Presence Synchronization

Realtime subscriptions alone are insufficient for resolving initial presence state because presence events may have been emitted before subscription began.

To synchronize presence state:

1. Resolve relevant users.
2. Read active session leases.
3. Derive current online state.
4. Subscribe to future realtime presence events.

This guarantees immediate and correct presence state without requiring polling.

# Dynamic Presence Subscriptions

Presence subscriptions are managed dynamically based on the currently relevant user set.

When a user becomes relevant:
- resolve current presence state,
- subscribe to `user.presence`.

When a user is no longer relevant:
- unsubscribe from `user.presence`.

# Multi-Session Semantics

Presence is session-based.

A user remains online while at least one active session lease exists.

Disconnecting a single session must not transition the user offline if other active sessions remain active.