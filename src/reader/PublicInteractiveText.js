import { translationDeadline } from "./translationDeadline";
import InteractiveText from "./InteractiveText";

// InteractiveText for the account-less shared-article page. Taps translate
// through /public_translate, which persists nothing for the visitor — there is
// no user to own a bookmark — and every tap asks the page's meter first, so
// after a handful of words the page can swap translation for a sign-up
// invitation. The request carries the word's *position*, never its text: the
// server reads the word from the article and caches the answer per position.
//
// meter: { allow(text) -> bool, remaining() -> n, onBlocked(reason) } where
// reason is "limit" (the free words are used up) or "rate" (the server said 429).
// askTarget(onChosen, onCancelled): the visitor hasn't picked a translation
// language yet; the page asks, then the tap resumes.
// part: how /public_translate addresses this text, when it is not the article's
// title or a fragment (the summary page's texts, a short text; the API names them).
// translateAt(toLang, position) -> promise: where to translate, when it is not
// an article's word.
export default class PublicInteractiveText extends InteractiveText {
  constructor({ link, getTargetLanguage, askTarget, meter, part, translateAt, ...rest }) {
    super({ ...rest, source: "public_article" });
    this.link = link;
    this.part = part;
    this.translateAt = translateAt ?? ((toLang, position) => this.api.publicTranslateWord(link, toLang, position));
    this.getTargetLanguage = getTargetLanguage;
    this.askTarget = askTarget;
    this.meter = meter;
    this.readOnly = true;
  }

  translate(word, fuseWithNeighbours, onSuccess, onFusionComplete = null) {
    if (!this.getTargetLanguage()) {
      this.askTarget(() => this.translate(word, fuseWithNeighbours, onSuccess, onFusionComplete), onSuccess);
      return;
    }
    // Check before fusing: fusion merges the tapped word into an already
    // translated neighbour, so a tap refused afterwards would wipe that
    // neighbour's translation. (Re-taps of translated words never get here.)
    if (this.meter.remaining() === 0) {
      this.meter.onBlocked("limit");
      onSuccess();
      return;
    }

    // Fusion, including MWE collapsing and widening, lives on Word so both
    // readers behave identically. Null means a partner already has it.
    word = word.fuseForTranslation(this.api, fuseWithNeighbours, onFusionComplete);
    if (word === null) {
      onSuccess();
      return;
    }

    const textToTranslate = word.mweExpression || word.word;
    if (!this.meter.allow(textToTranslate)) {
      this.meter.onBlocked("limit");
      onSuccess();
      return;
    }

    const isSeparatedMwe = !!word.token?.mwe_is_separated;
    const position = {
      part: this.part ?? this.articlePart(),
      // Article fragments name it paragraph_i; stored summary tokens, par_i.
      paragraph_i: word.token.paragraph_i ?? word.token.par_i,
      sent_i: word.token.sent_i,
      token_i: word.token.token_i,
      total_tokens: word.total_tokens,
      partner_token_i: isSeparatedMwe ? word.token.mwe_partner_indices?.[0] ?? -1 : -1,
    };

    // Without an answer in time, onSuccess stops the loading animation, as
    // it does on a failure. A late answer is still shown.
    const deadline = translationDeadline(onSuccess);

    this.translateAt(this.getTargetLanguage(), position)
      .then((data) => {
        word.updateTranslation(data.translation, data.source, null, null, false, null);
        word.isTranslationVisible = true;
        deadline.settle();
        onSuccess();
      })
      .catch((e) => {
        if (e.status === 429) this.meter.onBlocked("rate");
        else console.error("Public translation failed:", e);
        if (deadline.settle()) onSuccess();
      });
  }

  articlePart() {
    return this.contextIdentifier?.context_type === "ArticleTitle"
      ? "title"
      : this.contextIdentifier?.article_fragment_id;
  }

  // No account: nothing to log, no alternatives menu, no audio.
  pronounce() {}
  fetchAlternatives(word, onComplete) {
    onComplete && onComplete();
  }
}
