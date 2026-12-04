package httpapi

import (
	"context"
	"encoding/json"
	"errors"
	"net/http"
	"poolscope/internal/domain"
)

type Querier interface {
	Query(context.Context, string) (domain.Report, error)
}

func New(s Querier, webDir string, options ...Options) http.Handler {
	mux := http.NewServeMux()
	mux.HandleFunc("GET /healthz", func(w http.ResponseWriter, r *http.Request) { writeJSON(w, 200, map[string]string{"status": "ok"}) })
	mux.HandleFunc("GET /api/v1/tokens/{mint}/pools", func(w http.ResponseWriter, r *http.Request) {
		mint := r.PathValue("mint")
		if !domain.ValidAddress(mint) {
			writeError(w, r, domain.NewError("INVALID_ADDRESS", "请输入有效的 Solana mint 地址（32 字节 Base58）。", 400))
			return
		}
		result, err := s.Query(r.Context(), mint)
		if err != nil {
			writeError(w, r, err)
			return
		}
		writeJSON(w, 200, result)
	})
	mux.HandleFunc("GET /api/v1/demo", func(w http.ResponseWriter, r *http.Request) { writeJSON(w, 200, demo()) })
	mux.HandleFunc("GET /api/", func(w http.ResponseWriter, r *http.Request) {
		writeError(w, r, domain.NewError("NOT_FOUND", "接口不存在。", 404))
	})
	mux.Handle("GET /", http.FileServer(http.Dir(webDir)))
	return middleware(mux, options...)
}

func writeJSON(w http.ResponseWriter, status int, value any) {
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.Header().Set("Cache-Control", "no-store")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(value)
}
func writeError(w http.ResponseWriter, r *http.Request, err error) {
	e := &domain.Error{Code: "INTERNAL", Message: "查询未完成，请稍后重试。", Status: 500}
	var known *domain.Error
	if errors.As(err, &known) {
		e = known
	}
	if e.Status == 429 {
		w.Header().Set("Retry-After", "60")
	}
	writeJSON(w, e.Status, map[string]any{"error": map[string]string{"code": e.Code, "message": e.Message, "requestId": w.Header().Get("X-Request-ID")}})
}
