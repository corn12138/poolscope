FROM node:26-alpine AS web
WORKDIR /build/web
COPY web/package*.json ./
RUN npm ci
COPY web/ ./
RUN npm run build

FROM golang:1.26-alpine AS api
WORKDIR /build/server
COPY server/ ./
RUN CGO_ENABLED=0 go build -buildvcs=false -trimpath -ldflags="-s -w" -o /poolscope ./cmd/api
RUN CGO_ENABLED=0 go build -buildvcs=false -trimpath -ldflags="-s -w" -o /rpc-check ./cmd/rpc-check

FROM alpine:3.23
RUN apk add --no-cache ca-certificates && adduser -D -u 10001 app
WORKDIR /app
COPY --from=api /poolscope ./poolscope
COPY --from=api /rpc-check ./rpc-check
COPY --from=web /build/web/dist ./web/dist
ENV LISTEN_ADDR=0.0.0.0:8080 WEB_DIR=/app/web/dist DATA_PROVIDER=public
USER app
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s CMD wget -q -O /dev/null http://127.0.0.1:8080/healthz || exit 1
ENTRYPOINT ["./poolscope"]
