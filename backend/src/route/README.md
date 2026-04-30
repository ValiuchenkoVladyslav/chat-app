auth routes are only http routes for 2 reasons:
- holding connections with unathorized users exposes us for dos attack vectors
- we can use cookies for auth (we receive them in a handshake for websocket connection)
