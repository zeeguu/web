import LocalStorage from "../assorted/LocalStorage";

const Feature = {
  is_enabled: function (featureName) {
    return LocalStorage.hasFeature(featureName);
  },

  tiago_exercises: function () {
    return this.is_enabled("tiago_exercises");
  },

  extension_experiment1: function () {
    return this.is_enabled("extension_experiment_1");
  },
  daily_feedback: function () {
    return this.is_enabled("daily_feedback");
  },

  audio_exercises: function () {
    return this.is_enabled("audio_exercises");
  },

  has_gamification: function () {
    return this.is_enabled("gamification");
  },

  no_audio_exercises: function () {
    return this.is_enabled("no_audio_exercises");
  },

  verbal_flashcards: function () {
    return this.is_enabled("verbal_flashcards");
  },
  
  // An LLM settles lookups the translators disagree on, instead of the
  // alternatives menu opening by itself. Dev accounts only for now.
  resolve_disagreements: function () {
    return this.is_enabled("resolve_disagreements");
  },

  // "Copy link" in the exercise report dialog, for debugging. Dev accounts only.
  copy_exercise_link: function () {
    return this.is_enabled("copy_exercise_link");
  },

  always_open_externally: function () {
    return this.is_enabled("always_open_externally");
  },

  hide_onboarding_messages: function () {
    return this.is_enabled("hide_onboarding_messages");
  },

  // The student's class asked that they see only the texts their teacher
  // shares: no recommendation feed, no search, no shared inbox. The server
  // owns the decision (Cohort.only_classroom_texts).
  // `hide_recommendations` is the same flag under its original name, kept as of
  // 25 Aug 2026: an API that predates the rename emits only that one. Safe to
  // drop once every deployed API emits `classroom_only`.
  classroom_only: function () {
    return this.is_enabled("classroom_only") || this.is_enabled("hide_recommendations");
  },
};

export default Feature;
