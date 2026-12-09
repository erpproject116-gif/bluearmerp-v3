package sampledata

import (
	"errors"
	"fmt"
)

var (
	errEngineDisabled    = errors.New("sample data engine is disabled")
	errForbidden         = errors.New("forbidden")
	errIdempotencyKey    = errors.New("idempotency key required")
	errActiveBatch       = errors.New("another sample batch is active")
	errNoBatch           = errors.New("no sample batch to remove")
	errReservedTenant    = errors.New("sample data refused on leadgen and CMS operator tenants")
	errRealReferences    = errors.New("real rows still reference sample data")
	errInvalidTier       = errors.New("tier must be lite or standard")
)

type blockedRefError struct {
	ChildTable string
	ChildID    int64
	ParentTable string
}

func (e blockedRefError) Error() string {
	return fmt.Sprintf("real row %s id %d references sample %s", e.ChildTable, e.ChildID, e.ParentTable)
}

// import fmt for blockedRefError - fix