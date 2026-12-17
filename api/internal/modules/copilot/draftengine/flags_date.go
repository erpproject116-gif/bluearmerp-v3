package draftengine

import "time"

// DateFlags for holiday / Sunday delivery (flag, don't block).
type DateFlags struct {
	HolidayName string
	IsHoliday   bool
	IsSundayDelivery bool
	Message     string
}

// FlagDeliveryDate checks HR holidays and Sunday for delivery dates only.
func FlagDeliveryDate(d time.Time, holidays map[string]string, isDelivery bool) DateFlags {
	d = d.In(ManilaLocation())
	key := d.Format("2006-01-02")
	var f DateFlags
	if name, ok := holidays[key]; ok {
		f.IsHoliday = true
		f.HolidayName = name
		f.Message = d.Format("2 Jan 2006") + " is a company holiday (" + name + "), continue?"
	}
	if isDelivery && d.Weekday() == time.Sunday {
		f.IsSundayDelivery = true
		msg := d.Format("2 Jan 2006") + " is a Sunday, continue?"
		if f.Message == "" {
			f.Message = msg
		} else {
			f.Message += " Also a Sunday."
		}
	}
	return f
}
