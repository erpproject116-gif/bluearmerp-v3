package demoonboard

import (
	"fmt"
	"log"
)

func logGuestMetric(event string, fields map[string]any) {
	msg := "guest_demo_metric event=" + event
	for k, v := range fields {
		msg += " " + k + "=" + fmt.Sprint(v)
	}
	log.Print(msg)
}