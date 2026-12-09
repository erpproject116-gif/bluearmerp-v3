package samplescope

import (
	"context"
	"strings"
)

type Mode string

const (
	ModeReal    Mode = "real"
	ModeSample  Mode = "sample"
	ModeEngine  Mode = "engine"
	headerSample = "X-Sample-View"
)

type ctxKey int

const (
	keyMode ctxKey = iota
	keyWriteBatch
)

func WithMode(ctx context.Context, m Mode) context.Context {
	return context.WithValue(ctx, keyMode, m)
}

func WithWriteBatch(ctx context.Context, batchID int64) context.Context {
	return context.WithValue(ctx, keyWriteBatch, batchID)
}

func FromContext(ctx context.Context) Mode {
	if v, ok := ctx.Value(keyMode).(Mode); ok && v != "" {
		return v
	}
	return ModeReal
}

func WriteBatchFromContext(ctx context.Context) int64 {
	if v, ok := ctx.Value(keyWriteBatch).(int64); ok {
		return v
	}
	return 0
}

func ModeString(m Mode) string {
	return string(m)
}

// TenantSampleInfo is the minimal tenant facts needed to resolve client view mode.
type TenantSampleInfo struct {
	TenantID    int64
	IsDemo      bool
	BatchLoaded bool
}

// ParseClientMode maps the client header to a safe view mode (never Engine).
func ParseClientMode(header string, info TenantSampleInfo) Mode {
	if info.IsDemo {
		return ModeSample
	}
	if !info.BatchLoaded {
		return ModeReal
	}
	switch strings.ToLower(strings.TrimSpace(header)) {
	case string(ModeSample):
		return ModeSample
	default:
		return ModeReal
	}
}

func ClientHeaderName() string {
	return headerSample
}