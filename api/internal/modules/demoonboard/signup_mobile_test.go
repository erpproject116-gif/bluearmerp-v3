package demoonboard

import "testing"

func TestOptionalDemoSignupMobile(t *testing.T) {
	mobile, err := optionalDemoSignupMobile("")
	if err != "" || mobile != "" {
		t.Fatalf("empty mobile = (%q, %q), want (\"\", \"\")", mobile, err)
	}
	mobile, err = optionalDemoSignupMobile("   ")
	if err != "" || mobile != "" {
		t.Fatalf("whitespace mobile = (%q, %q), want (\"\", \"\")", mobile, err)
	}
	mobile, err = optionalDemoSignupMobile("0917 123 4567")
	if err != "" || mobile != "+639171234567" {
		t.Fatalf("valid mobile = (%q, %q)", mobile, err)
	}
	mobile, err = optionalDemoSignupMobile("not-a-phone")
	if err == "" {
		t.Fatalf("invalid mobile should error, got %q", mobile)
	}
}