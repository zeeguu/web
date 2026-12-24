import { APIContext } from "../../contexts/APIContext";
import InteractiveText from "../../reader/InteractiveText";
import { Exercise } from "../exerciseTypes/Exercise.sc";
import { adaptExerciseBookmark } from "../utils/exerciseBookmarkAdapter";
import ContextWithExchange from "./ContextWithExchange";

const FAKE_API = { fetchAndSortContexts: () => Promise.resolve([]) };
const FAKE_SPEECH = { language: "da", speakOut: () => {} };

const isPunctuation = (text) => /^[.,]$/.test(text);

// `sentence` has its punctuation separated by spaces, one token each.
function exerciseProps({ sentence, from, to, isExerciseOver }) {
  const words = sentence.split(" ");
  const fromWords = from.split(" ");
  const tokens = words.map((text, i) => ({
    text,
    sent_i: 0,
    token_i: i,
    is_sent_start: i === 0,
    is_punct: isPunctuation(text),
    has_space: i < words.length - 1 && !isPunctuation(words[i + 1]),
  }));
  const exerciseBookmark = {
    id: 1,
    user_word_id: 1,
    from,
    to,
    from_lang: "da",
    context_tokenized: [[tokens]],
    t_sentence_i: 0,
    t_token_i: words.indexOf(fromWords[0]),
    t_total_token: fromWords.length,
  };
  const interactiveText = new InteractiveText({
    tokenizedParagraphs: exerciseBookmark.context_tokenized,
    api: FAKE_API,
    previousBookmarks: [adaptExerciseBookmark(exerciseBookmark)],
    language: "da",
    zeeguuSpeech: FAKE_SPEECH,
  });
  return { exerciseBookmark, interactiveText, isExerciseOver, highlightExpression: from, onExampleUpdated: () => {} };
}

export default {
  title: "Exercises/ContextWithExchange",
  component: ContextWithExchange,
  loaders: [({ args }) => ({ props: exerciseProps(args) })],
  render: (_, { loaded: { props } }) => (
    <APIContext.Provider value={FAKE_API}>
      <Exercise style={{ maxWidth: 375 }}>
        <ContextWithExchange {...props} />
      </Exercise>
    </APIContext.Provider>
  ),
};

const PARKING = {
  sentence: "Det er svært at finde en parkeringsplads i centrum om lørdagen .",
  from: "er svært",
  to: "is difficult",
};

export const BeforeAnswer = { args: { ...PARKING, isExerciseOver: false } };

export const Answered = { args: { ...PARKING, isExerciseOver: true } };

export const OneLine = {
  args: { sentence: "Jeg er træt .", from: "træt", to: "tired", isExerciseOver: true },
};

export const LongSentence = {
  args: {
    sentence:
      "Selvom det regnede hele dagen , valgte de alligevel at cykle ud til stranden for at mødes med deres gamle venner .",
    from: "alligevel",
    to: "nevertheless",
    isExerciseOver: true,
  },
};
