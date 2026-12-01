import { useContext, useEffect, useRef, useState } from "react";
import styled from "styled-components";

import { SpeechContext } from "../contexts/SpeechContext";
import InteractiveText from "../reader/InteractiveText";
import { TranslatableText } from "../reader/TranslatableText";
import { MainText } from "../reader/ArticleReader.sc";
import LoadingAnimation from "../components/LoadingAnimation";
import FullWidthErrorMsg from "../components/FullWidthErrorMsg.sc";
import useUserPreferences from "../hooks/useUserPreferences";
import useReaderFontSize from "../hooks/useReaderFontSize";
import strings from "../i18n/definitions";
import { lessonHasDialogue } from "./audioUtils";

// The API's ContextType.LESSON_DIALOGUE
const LESSON_DIALOGUE_CONTEXT = { context_type: "LessonDialogue" };

// The word a Vocabulary lesson's dialogue is about, over it: a lesson has one
// dialogue per word.
const DialogueWord = styled.p`
  margin: 0 0 8px;
  font-size: 0.85em;
  font-weight: 600;
  color: var(--text-secondary);
`;

// One spoken line per paragraph, each opened with a dash, as dialogue is
// written in most of the languages learned here. The dash is drawn, not
// part of the text, so it is never a word to tap, save or hear.
// Its own card, close under the player's: inside the player card the reading
// text and the controls competed. The page's color with a thin border, so it
// reads as a sheet of text next to the player's yellow, not a second player.
const DialogueLines = styled.div`
  max-width: 600px;
  margin: 8px auto 20px;
  padding: 14px 20px 6px;
  border: 1px solid var(--border-color);
  border-radius: 12px;
  background: var(--bg-primary);
  text-align: left;
  line-height: 1.4;

  .textParagraph {
    margin-bottom: 0.6em;
  }
  .textParagraph::before {
    content: "\\2013\\00a0";
    color: var(--text-secondary);
  }
`;

// Under the player, on today's lesson and on an opened past lesson: the
// lesson's dialogue, word by word like a short text, to read along or after;
// for a Vocabulary lesson, the dialogue of each of its words.
// Hidden until asked for: the lessons are listening practice, and an A0
// lesson promises the learner will understand the dialogue by the end.
//
// A hook, not a component: its button sits in the player's row of actions
// (LessonActionRow, next to Share) and its text in a card under the player, so the two
// are placed by the caller. Loaded once: hiding and showing again needs no
// request; another lesson starts afresh.
//
// Returns { available, shown, loading, toggle, content }: available is false
// for a lesson without a dialogue (no button then), content is what goes
// under the player (loading, an error, or the text).
export function useLessonDialogue(api, lesson) {
  const speech = useContext(SpeechContext);
  // One per dialogue: { word, translation, interactiveText }
  const [dialogues, setDialogues] = useState(null);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  // The script had no dialogue to read (the API's 404): no button either
  const [noDialogue, setNoDialogue] = useState(false);

  const lessonId = lesson?.lesson_id;
  // The lesson shown now: an answer for one shown before is dropped (a
  // Vocabulary lesson's dialogues take a while to make the first time)
  const currentLessonId = useRef(lessonId);
  currentLessonId.current = lessonId;
  useEffect(() => {
    setDialogues(null);
    setOpen(false);
    setLoading(false);
    setFailed(false);
    setNoDialogue(false);
  }, [lessonId]);

  const available = !!lessonId && lessonHasDialogue(lesson) && !noDialogue;

  function logOpened(sourceId) {
    api.logUserActivity(api.OPEN_LESSON_DIALOGUE, "", lesson.lesson_id, "", sourceId);
  }

  function show() {
    if (dialogues) {
      logOpened(dialogues[0].interactiveText.sourceId);
      setOpen(true);
      return;
    }
    if (loading) return;
    setLoading(true);
    setFailed(false);
    const askedFor = lesson.lesson_id;
    const stillShown = () => currentLessonId.current === askedFor;
    api.getLessonDialogues(
      askedFor,
      (loaded) => {
        if (!stillShown()) return;
        setLoading(false);
        setDialogues(
          loaded.map((each) => ({
            word: each.word,
            translation: each.translation,
            interactiveText: new InteractiveText({
              tokenizedParagraphs: each.tokenized_paragraphs,
              sourceId: each.source_id,
              previousBookmarks: each.past_bookmarks,
              api,
              language: each.language,
              source: "lesson_dialogue",
              zeeguuSpeech: speech,
              contextIdentifier: LESSON_DIALOGUE_CONTEXT,
            }),
          })),
        );
        logOpened(loaded[0].source_id);
        setOpen(true);
      },
      () => stillShown() && setNoDialogue(true),
      () => {
        if (!stillShown()) return;
        setLoading(false);
        setFailed(true);
      },
    );
  }

  const shown = !!(open && dialogues);

  const content = available ? (
    <>
      {loading && <LoadingAnimation />}
      {failed && <FullWidthErrorMsg>{strings.couldNotOpenDialogue}</FullWidthErrorMsg>}
      {/* Kept mounted once loaded and only hidden, so showing it again
          does not fetch the reader's preferences again */}
      {dialogues && (
        <div hidden={!shown}>
          <DialogueTexts api={api} dialogues={dialogues} />
        </div>
      )}
    </>
  ) : null;

  return { available, shown, loading, toggle: shown ? () => setOpen(false) : show, content };
}

// The texts at the reader's settings (translate, pronounce, text size): the
// same stored preferences, read once for all of a lesson's dialogues, when
// they are first shown. A Vocabulary lesson's each under its word.
function DialogueTexts({ api, dialogues }) {
  const { translateInReader, pronounceInReader, showMweHints } = useUserPreferences(api);
  const [readerFontSize] = useReaderFontSize();

  return dialogues.map(({ word, translation, interactiveText }) => (
    <DialogueLines key={interactiveText.sourceId} style={{ fontSize: `${readerFontSize}px` }}>
      {word && <DialogueWord>{`${word} – ${translation}`}</DialogueWord>}
      <MainText>
        <TranslatableText
          interactiveText={interactiveText}
          translating={translateInReader}
          pronouncing={pronounceInReader}
          showMweHints={showMweHints}
        />
      </MainText>
    </DialogueLines>
  ));
}
