package httpapi

import (
	"context"
	"net"
	"net/http"
	"net/netip"
	"poolscope/internal/domain"
	"sync"
	"time"
)

type Limiter interface {
	Allow(context.Context, string) (bool, error)
}
type Options struct {
	Limiter     Limiter
	TrustVercel bool
}

func clientIP(r *http.Request, trustVercel bool) (string, error) {
	host, _, _ := net.SplitHostPort(r.RemoteAddr)
	// Vercel's canonical header preserves the ingress identity when internal
	// proxies append hops to X-Forwarded-For. Trust it only in Vercel runtime;
	// do not fall back to an ambiguous proxy chain or a caller-supplied header.
	if trustVercel {
		host = r.Header.Get("X-Vercel-Forwarded-For")
	}
	ip, err := netip.ParseAddr(host)
	if err != nil {
		return "", domain.NewError("INVALID_CLIENT", "无法确认请求来源。", 400)
	}
	ip = ip.Unmap()
	if ip.Is6() {
		// A rotating IPv6 privacy address must not create a fresh quota each time.
		return netip.PrefixFrom(ip, 64).Masked().String(), nil
	}
	return ip.String(), nil
}

type quota struct {
	start time.Time
	count int
}
type localLimiter struct {
	mu      sync.Mutex
	clients map[string]quota
}

func newLocalLimiter() *localLimiter { return &localLimiter{clients: map[string]quota{}} }
func (l *localLimiter) Allow(_ context.Context, ip string) (bool, error) {
	l.mu.Lock()
	defer l.mu.Unlock()
	now := time.Now()
	for key, q := range l.clients {
		if now.Sub(q.start) >= time.Minute {
			delete(l.clients, key)
		}
	}
	q := l.clients[ip]
	if q.count == 0 {
		q.start = now
	}
	if q.count >= 60 || (q.count == 0 && len(l.clients) >= 512) {
		return false, nil
	}
	q.count++
	l.clients[ip] = q
	return true, nil
}
