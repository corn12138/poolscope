package httpapi

import (
	"crypto/rand"
	"encoding/hex"
	"log/slog"
	"net/http"
	"poolscope/internal/domain"
	"strings"
	"time"
)

type recorder struct {
	http.ResponseWriter
	status int
}

func (w *recorder) WriteHeader(code int) { w.status = code; w.ResponseWriter.WriteHeader(code) }

func middleware(next http.Handler, options ...Options) http.Handler {
	opts := Options{Limiter: newLocalLimiter()}
	if len(options) > 0 {
		opts = options[0]
	}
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
			ip, err := clientIP(r, opts.TrustVercel)
			if err != nil {
				// Presence/counts diagnose ingress integration without logging raw IPs.
				slog.Warn("client_identity_invalid", "request_id", requestID, "trusted_vercel", opts.TrustVercel, "canonical_present", r.Header.Get("X-Vercel-Forwarded-For") != "", "forwarded_entries", len(strings.Split(r.Header.Get("X-Forwarded-For"), ",")))
				writeError(out, r, err)
				return
			}
			allowed, err := opts.Limiter.Allow(r.Context(), ip)
			if err != nil {
				writeError(out, r, domain.NewError("SHARED_UNAVAILABLE", "共享限流暂时不可用，请稍后重试。", 503))
				return
			}
			if !allowed {
				writeError(out, r, domain.NewError("RATE_LIMIT", "请求较多，请一分钟后重试。", 429))
				return
			}
		}
		next.ServeHTTP(out, r)
	})
}
