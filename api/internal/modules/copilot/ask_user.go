package copilot

import "encoding/json"

// ClarifyPayload is returned when the model (or keyword path) needs the user to choose.
type ClarifyPayload struct {
	Question string   `json:"question"`
	Choices  []string `json:"choices"`
}

func toolAskUser(args map[string]any) toolResult {
	q := argString(args, "question")
	if q == "" {
		q = "Which one did you mean?"
	}
	choices := []string{}
	if raw, ok := args["choices"].([]any); ok {
		for _, c := range raw {
			if s, ok := c.(string); ok && s != "" {
				choices = append(choices, s)
				if len(choices) >= 5 {
					break
				}
			}
		}
	}
	payload := ClarifyPayload{Question: q, Choices: choices}
	raw, _ := json.Marshal(payload)
	return toolResult{
		Name: "ask_user",
		OK:   true,
		Data: raw,
	}
}
