// The daily lesson types and the subject length, shared by SuggestionSelector
// and SituationPicker.

export const MAX_SUGGESTION_LENGTH = 80;

export const SUGGESTION_TYPES = {
  auto: {
    label: "Vocabulary",
    description: "A new lesson built from words on your study list, each in a short dialogue.",
    placeholder: null,
  },
  topic: {
    label: "Topic",
    // The description is folded into the input's placeholder so the dialog never
    // shows two stacked texts — instruction + examples live where you type.
    placeholder: "A subject you care about — e.g. cooking, climate, football",
  },
  situation: {
    label: "Situation",
    placeholder: "A real-world situation to role-play — e.g. at a café, a job interview",
  },
};
