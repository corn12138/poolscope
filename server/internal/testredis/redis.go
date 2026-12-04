// Package testredis runs an isolated real Redis for cross-instance policy tests.
package testredis

import (
	"context"
	"encoding/json"
	"fmt"
	"os"
	"os/exec"
	"path/filepath"
	"testing"
	"time"
)

type Redis struct{ socket string }

func Start(t *testing.T) *Redis {
	t.Helper()
	if _, err := exec.LookPath("redis-server"); err != nil {
		t.Fatal("redis-server required for distributed policy tests")
	}
	if _, err := exec.LookPath("redis-cli"); err != nil {
		t.Fatal("redis-cli required for distributed policy tests")
	}
	// macOS Unix socket paths are short; testing.TempDir paths can exceed them.
	dir, err := os.MkdirTemp("/tmp", "poolscope-redis-")
	if err != nil {
		t.Fatal(err)
	}
	r := &Redis{socket: filepath.Join(dir, "redis.sock")}
	cmd := exec.Command("redis-server", "--port", "0", "--unixsocket", r.socket, "--unixsocketperm", "700", "--save", "", "--appendonly", "no", "--dir", dir)
	if err := cmd.Start(); err != nil {
		os.RemoveAll(dir)
		t.Fatal(err)
	}
	t.Cleanup(func() { _ = cmd.Process.Kill(); _ = cmd.Wait(); _ = os.RemoveAll(dir) })
	deadline := time.Now().Add(3 * time.Second)
	for time.Now().Before(deadline) {
		if _, err := r.Command(context.Background(), "PING"); err == nil {
			return r
		}
		time.Sleep(10 * time.Millisecond)
	}
	t.Fatal("isolated Redis failed to start")
	return nil
}

func (r *Redis) Command(ctx context.Context, args ...string) (json.RawMessage, error) {
	command := append([]string{"-s", r.socket, "--json"}, args...)
	data, err := exec.CommandContext(ctx, "redis-cli", command...).Output()
	if err != nil {
		return nil, err
	}
	if !json.Valid(data) {
		return nil, fmt.Errorf("Redis command failed: %s", data)
	}
	return data, nil
}

func (r *Redis) Eval(ctx context.Context, script string, keys []string, args ...any) (json.RawMessage, error) {
	command := []string{"EVAL", script, fmt.Sprint(len(keys))}
	command = append(command, keys...)
	for _, a := range args {
		command = append(command, fmt.Sprint(a))
	}
	return r.Command(ctx, command...)
}
