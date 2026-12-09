package samplescope

import "testing"

func TestParseClientMode(t *testing.T) {
	paidWithBatch := TenantSampleInfo{TenantID: 1, BatchLoaded: true}
	if got := ParseClientMode("sample", paidWithBatch); got != ModeSample {
		t.Fatalf("expected sample, got %s", got)
	}
	if got := ParseClientMode("engine", paidWithBatch); got != ModeReal {
		t.Fatalf("engine header must map to real, got %s", got)
	}
	if got := ParseClientMode("bogus", paidWithBatch); got != ModeReal {
		t.Fatalf("bogus must map to real, got %s", got)
	}
	if got := ParseClientMode("sample", TenantSampleInfo{TenantID: 1, BatchLoaded: false}); got != ModeReal {
		t.Fatalf("no batch must ignore sample header, got %s", got)
	}
	if got := ParseClientMode("real", TenantSampleInfo{TenantID: 1, IsDemo: true}); got != ModeSample {
		t.Fatalf("demo tenant must force sample, got %s", got)
	}
}