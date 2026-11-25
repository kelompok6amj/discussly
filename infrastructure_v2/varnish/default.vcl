vcl 4.1;
import std;

backend default {
    .host = "127.0.0.1";
    .port = "8080";
    .probe = {
        .url = "/api/health";
        .timeout = 2s;
        .interval = 3s;
        .window = 5;
        .threshold = 3;
    }
}

acl purge_acl {
    "localhost";
    "127.0.0.1";
    "::1";
}

sub vcl_recv {
    if (req.method == "PURGE") {
        if (!client.ip ~ purge_acl) { return (synth(405, "Purge not allowed")); }
        return (purge);
    }

    if (req.method != "GET" && req.method != "HEAD") { return (pass); }

    # Authenticated or session-bearing requests must bypass shared cache.
    if (req.http.Authorization || req.http.Cookie ~ "discussly_session") {
        return (pass);
    }

    # Dynamic/private/admin/write-sensitive routes.
    if (req.url ~ "^/api/auth" ||
        req.url ~ "^/api/upload" ||
        req.url ~ "^/api/admin" ||
        req.url ~ "^/api/messages" ||
        req.url ~ "^/api/notifications" ||
        req.url ~ "^/api/reports" ||
        req.url ~ "^/admin" ||
        req.url ~ "^/settings" ||
        req.url ~ "^/saved" ||
        req.url ~ "^/notifications" ||
        req.url ~ "^/messages") {
        return (pass);
    }

    # Strip cookies for anonymous cacheable content only.
    unset req.http.Cookie;
    return (hash);
}

sub vcl_backend_response {
    # Never cache responses with set-cookie.
    if (beresp.http.Set-Cookie) {
        set beresp.uncacheable = true;
        set beresp.ttl = 0s;
        return (deliver);
    }

    # Respect backend cache policy.
    if (beresp.http.Cache-Control ~ "(private|no-cache|no-store)") {
        set beresp.uncacheable = true;
        set beresp.ttl = 0s;
        return (deliver);
    }

    # Static assets can be cached longer.
    if (bereq.url ~ "^/_next/static/" || bereq.url ~ "^/favicon" || bereq.url ~ "^/api/uploads/") {
        set beresp.ttl = 1h;
        set beresp.grace = 10m;
        return (deliver);
    }

    # Anonymous public API/pages - short TTL only.
    if (bereq.url ~ "^/api/posts" || bereq.url ~ "^/api/search" || bereq.url ~ "^/api/users/" || bereq.url == "/" || bereq.url ~ "^/u/" || bereq.url ~ "^/post/") {
        set beresp.ttl = 15s;
        set beresp.grace = 30s;
        return (deliver);
    }

    set beresp.ttl = 0s;
    return (deliver);
}

sub vcl_deliver {
    if (obj.hits > 0) {
        set resp.http.X-Varnish-Cache = "HIT";
        set resp.http.X-Varnish-Hits = obj.hits;
    } else {
        set resp.http.X-Varnish-Cache = "MISS";
    }
    return (deliver);
}
