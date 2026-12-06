import { Zeeguu_API } from "./classDef";
import { AUDIO_STATUS } from "../dailyAudio/AudioLessonConstants";
import { buildRateLimitError } from "../utils/rateLimitNotice";
import * as Sentry from "@sentry/react";

function getTimezoneOffsetMinutes() {
  return new Date().getTimezoneOffset() * -1;
}

// Shared POST-with-FormData helper: fetch + 4xx/5xx → throw with the server's
// `error`, success → JSON to `callback`, failure → Sentry-tagged report + onError.
// Used by every daily-audio mutation that posts a small form (set-enabled,
// configure, etc.) so adding another endpoint or changing the error format is
// one place to touch.
function postForm(api, path, formData, callback, onError, endpointTag) {
  fetch(api._appendSessionToUrl(path), { method: "POST", body: formData })
    .then((response) => {
      if (response.status === 429) {
        return buildRateLimitError(response).then((err) => {
          throw err;
        });
      }
      if (!response.ok) {
        return response.json().then((data) => {
          throw new Error(data.error || "Network response was not ok");
        });
      }
      return response.json();
    })
    .then((data) => {
      if (callback) callback(data);
    })
    .catch((error) => {
      console.error(`Error in ${endpointTag}:`, error);
      if (!error?.rateLimited) {
        Sentry.captureException(error, { tags: { endpoint: endpointTag } });
      }
      if (onError) onError(error);
    });
}

// All daily-audio endpoints take `lang` explicitly so a fast language switch in
// the UI can't race against the server's lagged user.learned_language. Pass the
// learned-language code the caller is currently displaying.

/**
 * Today's daily-audio state for the given learned-language.
 *
 * `callback` always receives an OBJECT (never `null` — that contract changed
 * when subscription state started piggybacking on this endpoint). Use
 * `data.lesson_id` to distinguish:
 *   - lesson present → has `lesson_id`, `audio_url`, `title`, …, plus
 *     `subscription_status` / `next_lesson_date` / `paused`.
 *   - no lesson      → no `lesson_id`; only the subscription fields. Decide
 *     what to render from `subscription_status` (active | off | not_subscribed).
 */
Zeeguu_API.prototype.getTodaysLesson = function (lang, callback, onError) {
  const langParam = lang ? `&language=${encodeURIComponent(lang)}` : "";
  this._getJSON(
    `get_todays_lesson?timezone_offset=${getTimezoneOffsetMinutes()}${langParam}`,
    (data) => {
      if (data.lesson === null) return callback(data);
      const audioUrl = `${this.baseAPIurl}${data.audio_url}`;
      callback({ ...data, audio_url: audioUrl });
    },
    { onError },
  );
};

Zeeguu_API.prototype.setDailySubscriptionEnabled = function (lang, enabled, callback, onError) {
  this.apiLog("POST set_daily_subscription_enabled");
  const formData = new FormData();
  formData.append("enabled", enabled ? "true" : "false");
  if (lang) formData.append("language", lang);
  postForm(this, "set_daily_subscription_enabled", formData, callback, onError, "set_daily_subscription_enabled");
};

Zeeguu_API.prototype.getDailySubscription = function (lang, callback, onError) {
  const url = lang ? `daily_subscription?language=${encodeURIComponent(lang)}` : "daily_subscription";
  this._getJSON(url, callback, { onError });
};

Zeeguu_API.prototype.configureDailySubscription = function (lang, lessonType, suggestion, callback, onError) {
  this.apiLog("POST configure_daily_subscription");
  const formData = new FormData();
  formData.append("lesson_type", lessonType);
  if (suggestion) formData.append("suggestion", suggestion);
  if (lang) formData.append("language", lang);
  postForm(this, "configure_daily_subscription", formData, callback, onError, "configure_daily_subscription");
};

Zeeguu_API.prototype.generateDailyLesson = function (callback, onError, suggestion, suggestionType) {
  this.apiLog("POST generate_daily_lesson");

  const formData = new FormData();
  const timezoneOffset = getTimezoneOffsetMinutes();
  formData.append("timezone_offset", timezoneOffset);
  if (suggestion) {
    formData.append("suggestion", suggestion);
    if (suggestionType) {
      formData.append("lesson_type", suggestionType);
    }
  }

  fetch(this._appendSessionToUrl("generate_daily_lesson"), {
    method: "POST",
    body: formData,
  })
    .then((response) => {
      if (response.status === 429) {
        return buildRateLimitError(response).then((err) => {
          throw err;
        });
      }
      if (!response.ok) {
        return response.json().then((data) => {
          throw new Error(data.message || data.error || "Network response was not ok");
        });
      }
      return response.json();
    })
    .then((data) => {
      if (data.status === AUDIO_STATUS.GENERATING) {
        // Generation started in background — polling will handle the rest
        callback(data);
      } else if (data.audio_url) {
        // Existing lesson returned directly
        const audioUrl = `${this.baseAPIurl}${data.audio_url}`;
        callback({ ...data, audio_url: audioUrl });
      } else {
        throw new Error("No audio URL in response");
      }
    })
    .catch((error) => {
      console.error("Error generating daily lesson:", error);
      if (!error?.rateLimited) {
        Sentry.captureException(error, { tags: { endpoint: "generate_daily_lesson" } });
      }
      if (onError) {
        onError(error);
      }
    });
};

Zeeguu_API.prototype.getSharedAudioLesson = function (shareUuid, callback, onError) {
  this._getJSON(
    `shared_audio_lesson/${shareUuid}`,
    (data) => callback({ ...data, audio_url: `${this.baseAPIurl}${data.audio_url}` }),
    { onError },
  );
};

Zeeguu_API.prototype.createLessonShareLink = function (lessonId) {
  return fetch(this._appendSessionToUrl(`create_lesson_share_link/${lessonId}`), {
    method: "POST",
  }).then((response) => {
    if (!response.ok) {
      return response.json().then((data) => {
        throw new Error(data.error || `Failed to create share link (${response.status})`);
      });
    }
    return response.json();
  });
};

// lessonId: the lesson on screen. Send it — that lesson can be a paused one from
// an earlier day, which the backend's today-only fallback would not find.
Zeeguu_API.prototype.deleteTodaysLesson = function (callback, onError, lessonId) {
  this.apiLog("DELETE delete_todays_lesson");

  const params = new URLSearchParams();
  params.set("timezone_offset", getTimezoneOffsetMinutes());
  if (lessonId) params.set("lesson_id", lessonId);

  fetch(this._appendSessionToUrl(`delete_todays_lesson?${params}`), {
    method: "DELETE",
  })
    .then((response) => {
      if (response.status === 429) {
        return buildRateLimitError(
          response,
          "You've deleted several lessons recently. Please try again in a few hours.",
        ).then((err) => {
          throw err;
        });
      }
      if (!response.ok) {
        return response.json().then((data) => {
          throw new Error(data.message || data.error || "Network response was not ok");
        });
      }
      return response.json();
    })
    .then((data) => {
      callback(data);
    })
    .catch((error) => {
      console.error("Error deleting today's lesson:", error);
      if (!error?.rateLimited) {
        Sentry.captureException(error, { tags: { endpoint: "delete_todays_lesson" } });
      }
      if (onError) {
        onError(error);
      }
    });
};

// The dialogues of one of the learner's lessons, in the order heard: a topic
// or situation lesson's one, or one per word of a Vocabulary lesson, each
// {title, language, source_id, speakers, tokenized_paragraphs, past_bookmarks}
// and, for a word, {word, translation}. callback gets the list. Made on the
// server the first time anyone asks for them. Plain fetch rather than
// _getJSON: a 404 is an expected answer (a lesson whose script has no
// dialogue to read), which _getJSON would report to Sentry.
Zeeguu_API.prototype.getLessonDialogues = function (lessonId, callback, onNoDialogue, onError) {
  const endpoint = `lesson_dialogues/${lessonId}`;
  this.apiLog("GET" + endpoint);
  fetch(this._appendSessionToUrl(endpoint))
    .then((response) => {
      if (response.status === 404) return null;
      if (!response.ok) {
        const err = new Error(`HTTP ${response.status} on GET ${endpoint}`);
        Sentry.captureException(err, { tags: { endpoint, method: "GET" } });
        throw err;
      }
      return response.json();
    })
    .then((data) => (data?.dialogues?.length ? callback(data.dialogues) : onNoDialogue()))
    .catch((error) => onError && onError(error));
};

Zeeguu_API.prototype.getPastDailyLessons = function (limit, offset, callback, onError) {
  const params = new URLSearchParams();
  if (limit) params.set("limit", limit);
  if (offset) params.set("offset", offset);
  params.set("timezone_offset", getTimezoneOffsetMinutes());
  this._getJSON(`past_daily_lessons?${params}`, callback, { onError });
};

Zeeguu_API.prototype.updateLessonState = function (lessonId, action, positionSeconds, callback, onError) {
  this.apiLog(`POST update_lesson_state/${lessonId}`);
  
  const payload = { action };
  
  // Add position_seconds for pause action
  if (action === 'pause' && positionSeconds !== undefined) {
    payload.position_seconds = Math.floor(positionSeconds);
  }
  
  fetch(this._appendSessionToUrl(`update_lesson_state/${lessonId}`), {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  })
    .then((response) => {
      if (!response.ok) {
        return response.json().then(data => {
          throw new Error(data.error || "Network response was not ok");
        });
      }
      return response.json();
    })
    .then((data) => {
      if (callback) callback(data);
    })
    .catch((error) => {
      console.error("Error updating lesson state:", error);
      Sentry.captureException(error, { tags: { endpoint: "update_lesson_state" } });
      if (onError) {
        onError(error);
      }
    });
};

// What the learner thought of a lesson, one aspect at a time:
// pace (slower | just_right | faster), repetition (more | just_right | less),
// length (longer | just_right | shorter), situation (stay | one of the lesson's
// next_situations). The answer is {lesson_id, feedback: {aspect: value}}.
Zeeguu_API.prototype.sendLessonFeedback = function (lessonId, aspect, value, callback, onError) {
  this.apiLog(`POST audio_lesson_feedback/${lessonId}`);
  fetch(this._appendSessionToUrl(`audio_lesson_feedback/${lessonId}`), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ aspect, value }),
  })
    .then((response) =>
      response.json().then((data) => {
        if (!response.ok) throw new Error(data.error || "Network response was not ok");
        return data;
      }),
    )
    .then((data) => {
      if (callback) callback(data);
    })
    .catch((error) => {
      console.error("Error sending lesson feedback:", error);
      Sentry.captureException(error, { tags: { endpoint: "audio_lesson_feedback" } });
      if (onError) onError(error);
    });
};

// How many lessons the learner has had in each situation, in one language:
// [{raw_suggestion, canonical_suggestion, lessons}].
Zeeguu_API.prototype.getAudioLessonSituations = function (language, callback, onError) {
  const params = language ? `?language=${encodeURIComponent(language)}` : "";
  this._getJSON(`audio_lesson_situations${params}`, callback, { onError });
};

// Removes a situation or topic from the learner's past ones (and Undo puts it
// back), from its own list only: removing the topic "Travel" leaves the
// situation "Travel". Their lessons in it stay in Past Lessons.
// lessonType: "situation" | "topic"
Zeeguu_API.prototype.hideAudioLessonSubject = function (language, lessonType, rawSuggestion, callback, onError) {
  const body = { language, lesson_type: lessonType, raw_suggestion: rawSuggestion };
  return this._postJSON("hide_audio_lesson_subject", body, callback, onError);
};

Zeeguu_API.prototype.unhideAudioLessonSubject = function (language, lessonType, rawSuggestion, callback, onError) {
  const body = { language, lesson_type: lessonType, raw_suggestion: rawSuggestion };
  return this._postJSON("unhide_audio_lesson_subject", body, callback, onError);
};

Zeeguu_API.prototype.checkDailyLessonFeasibility = function (callback, onError) {
  this._getJSON("check_daily_lesson_feasibility", callback, { onError });
};

Zeeguu_API.prototype.getAudioLessonGenerationProgress = function (callback, onError) {
  this._getJSON("audio_lesson_generation_progress", (data) => callback(data.progress), { onError });
};

// How the learner's audio lessons are said, for the Pace row and its dialog:
// {a0, answer_time: {value, choices: [{value, label}]}, repetition: {...}},
// labeled at the learner's level ("5–10 seconds", "each answer said twice").
// Saved with saveUserPreferences under the same keys.
Zeeguu_API.prototype.getAudioLessonSettings = function (callback, onError) {
  this._getJSON("audio_lesson_settings", callback, { onError });
};
