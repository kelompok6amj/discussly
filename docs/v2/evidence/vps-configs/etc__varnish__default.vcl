vcl 4.1;



import std;



# Backend points to HAProxy Internal listener on port 8080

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



# ACL for cache purging (localhost only)

acl purge_acl {

    "localhost";

    "127.0.0.1";

    "::1";

}



sub vcl_recv {

    # Purge logic

    if (req.method == "PURGE") {

        if (!client.ip ~ purge_acl) {

            return (synth(405, "Purge not allowed from this IP."));

        }

        return (purge);

    }



    # Only cache GET and HEAD

    if (req.method != "GET" && req.method != "HEAD") {

        return (pass);

    }



    # Bypass authenticated requests

    if (req.http.Authorization || req.http.Cookie ~ "discussly_session") {

        return (pass);

    }



    # Bypass private and dynamic endpoints

    if (req.url ~ "^/api/auth" ||

        req.url ~ "^/api/upload" ||

        req.url ~ "^/api/admin" ||

        req.url ~ "^/admin" ||

        req.url ~ "^/settings" ||

        req.url ~ "^/saved" ||

        req.url ~ "^/notifications" ||

        req.url ~ "^/messages" ||

        req.url ~ "saved=true") {

        return (pass);

    }



    # Remove any irrelevant cookies for public anonymous content

    unset req.http.Cookie;



    return (hash);

}



sub vcl_backend_response {

    # Don't cache Set-Cookie responses

    if (beresp.http.Set-Cookie) {

        set beresp.uncacheable = true;

        return (deliver);

    }



    # Cache public feeds and profiles

    if (bereq.url ~ "^/api/posts" || bereq.url ~ "^/api/users/" || bereq.url == "/" || bereq.url ~ "^/u/") {

        set beresp.ttl = 15s;

        set beresp.grace = 10s;

        return (deliver);

    }



    # Cache Next.js static assets

    if (bereq.url ~ "^/_next/static/" || bereq.url ~ "^/api/uploads/") {

        set beresp.ttl = 86400s;

        return (deliver);

    }



    # Respect Cache-Control from backend

    if (beresp.http.Cache-Control ~ "(private|no-cache|no-store)") {

        set beresp.uncacheable = true;

        return (deliver);

    }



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

