package comms

import (
	"os"
	"strings"
	"testing"
)

// Regression lock: demo workspaces must not send document email.
func TestSendDocumentEmail_SourceGuardsDemoBlock(t *testing.T) {
	src, err := os.ReadFile("send.go")
	if err != nil {
		t.Fatal(err)
	}
	text := string(src)
	if !strings.Contains(text, "tenantguard.IsDemo") {
		t.Fatal("SendDocumentEmail must call tenantguard.IsDemo")
	}
	if !strings.Contains(text, "email sending is disabled on demo workspaces") {
		t.Fatal("SendDocumentEmail must refuse demo tenants with the known error")
	}
}
