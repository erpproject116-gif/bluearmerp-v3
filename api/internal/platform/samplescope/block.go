package samplescope

import (
	"net/http"

	"github.com/bluearm/bluearm-erp-v3/api/internal/platform/response"
)

// BlockInSample writes 409 SAMPLE_NOT_ALLOWED when the request is in sample view mode.
func BlockInSample(w http.ResponseWriter, r *http.Request) bool {
	if FromContext(r.Context()) != ModeSample {
		return false
	}
	response.Err(w, http.StatusConflict, "Not available while viewing sample data.", "SAMPLE_NOT_ALLOWED")
	return true
}