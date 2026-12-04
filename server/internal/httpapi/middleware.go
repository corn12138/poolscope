package httpapi

import (
	"crypto/rand"
	"encoding/hex"
	"log/slog"
	"net"
	"net/http"
	"strings"
	"sync"
	"time"
)

type quota struct {
	start time.Time
	count int
}
type recorder struct {
	http.ResponseWriter
	status int
}

func (w *recorder) WriteHeader(code int) { w.status = code; w.ResponseWriter.WriteHeader(code) }

func middleware(next http.Handler) http.Handler {
	var mu sync.Mutex
	clients := map[string]quota{}
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		start := time.Now()
		var id [12]byte
		_, _ = rand.Read(id[:])
		requestID := hex.EncodeToString(id[:])
		w.Header().Set("X-Request-ID", requestID)
		w.Header().Set("X-Content-Type-Options", "nosniff")
		w.Header().Set("Referrer-Policy", "strict-origin-when-cross-origin")
		w.Header().Set("X-Frame-Options", "DENY")
		w.Header().Set("Content-Security-Policy", "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'")
		out := &recorder{ResponseWriter: w, status: 200}
		defer func() {
			slog.Info("request", "request_id", requestID, "method", r.Method, "status", out.status, "duration_ms", time.Since(start).Milliseconds())
		}()
		if strings.HasPrefix(r.URL.Path, "/api/") {
			// Do not trust client-controlled X-Forwarded-For. Behind a proxy this
			// deliberately shares a quota; production ingress must enforce its own limits.
			host, _, _ := net.SplitHostPort(r.RemoteAddr)
			mu.Lock()
			for key, q := range clients {
				if start.Sub(q.start) >= time.Minute {
					delete(clients, key)
				}
			}
			q := clients[host]
			if q.count == 0 {
				q.start = start
			}
			blocked := q.count >= 60 || (q.count == 0 && len(clients) >= 512)
			if !blocked {
				q.count++
				clients[host] = q
			}
			mu.Unlock()
			if blocked {
				out.Header().Set("Retry-After", "60")
				writeJSON(out, 429, map[string]any{"error": map[string]string{"code": "RATE_LIMIT", "message": "请求较多，请一分钟后重试。", "requestId": requestID}})
				return
			}
		}
		next.ServeHTTP(out, r)
	})
}
