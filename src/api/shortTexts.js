import { Zeeguu_API } from "./classDef";
import qs from "qs";

// Short texts a learner brings (a WhatsApp message, a mail paragraph):
// stored once on the server, listed per learner. See the API's
// endpoints/short_texts.py.

// Keeps the text and answers { id }. `language` when the learner corrected
// the guess; `insteadOf` the id of the text read in the wrong language,
// which then leaves the list.
Zeeguu_API.prototype.addShortText = function (text, { language = null, insteadOf = null } = {}, onSuccess, onError) {
  const payload = { text };
  if (language) payload.language = language;
  if (insteadOf) payload.instead_of = insteadOf;
  this._post(`/short_texts`, qs.stringify(payload), onSuccess, onError, true);
};

// The learner's texts, most recently opened first.
Zeeguu_API.prototype.getShortTexts = function (onSuccess, onError, { limit = 20, offset = 0 } = {}) {
  this._getJSON(`short_texts?limit=${limit}&offset=${offset}`, onSuccess, { onError });
};

// For the reader: { id, text, language, source_id, tokenized_paragraphs, past_bookmarks }
Zeeguu_API.prototype.getShortText = function (id, onSuccess, onError) {
  this._getJSON(`short_texts/${id}`, onSuccess, { onError });
};

// Record reopening a text already loaded in the client (bumps last_opened_at and logs open).
Zeeguu_API.prototype.touchShortText = function (id) {
  this._post(
    `/short_texts/${id}/touch`,
    "",
    () => {},
    () => {},
  );
};

// Off the learner's list; words learned from it stay.
Zeeguu_API.prototype.forgetShortText = function (id, onSuccess, onError) {
  this.apiLog("DELETE short_texts/" + id);
  fetch(this._appendSessionToUrl(`short_texts/${id}`), { method: "DELETE" })
    .then((response) => (response.ok ? onSuccess?.() : onError?.(`HTTP ${response.status}`)))
    .catch((e) => onError?.(e));
};

// The text on a photo (a sign, a flyer, a letter), as { text }: "" when it
// has none. Nothing is kept; the learner reads it as a short text if they want.
Zeeguu_API.prototype.textFromImage = function (image, onSuccess, onError) {
  const formData = new FormData();
  formData.append("image", image, "photo.jpg");
  this._postFormData("text_from_image", formData, onSuccess, onError);
};

// Links to a text, zeeguu.org/text/<code>. Plain fetch, as in publicArticle.js:
// a 404 is an expected answer here (the sharer removed the text).
function jsonOrThrow(response) {
  if (!response.ok) {
    const error = new Error(`HTTP ${response.status}`);
    error.status = response.status;
    throw error;
  }
  return response.json();
}

// The code of the learner's link to their text, made the first time.
Zeeguu_API.prototype.getShortTextLink = function (id) {
  return fetch(this._appendSessionToUrl(`short_texts/${id}/link`), { method: "POST" })
    .then(jsonOrThrow)
    .then((data) => data.code);
};

// Opening someone's link with an account: the id of the text, now also on
// this learner's list.
Zeeguu_API.prototype.addShortTextFromLink = function (code) {
  return fetch(this._appendSessionToUrl(`short_text_from_link/${encodeURIComponent(code)}`), { method: "POST" })
    .then(jsonOrThrow)
    .then((data) => data.id);
};

// Without an account: { language, part, tokenized_paragraphs }
Zeeguu_API.prototype.getPublicShortText = function (code, onSuccess, onError) {
  fetch(`${this.baseAPIurl}/public_short_text/${encodeURIComponent(code)}`)
    .then(jsonOrThrow)
    .then(onSuccess)
    .catch((e) => onError?.(e));
};

// As publicTranslateWord, for a word of a shared text.
Zeeguu_API.prototype.publicTranslateWordInText = function (code, toLang, position) {
  return fetch(`${this.baseAPIurl}/public_translate_short_text/${encodeURIComponent(code)}/${toLang}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(position),
  }).then(jsonOrThrow);
};
