import { APIContext } from "../../contexts/APIContext";
import InteractiveText from "../../reader/InteractiveText";
import { Exercise } from "../exerciseTypes/Exercise.sc";
import { adaptExerciseBookmark } from "../utils/exerciseBookmarkAdapter";
import { UserContext } from "../../contexts/UserContext";
import ClozeContextWithExchange from "./ClozeContextWithExchange";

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
  return { exerciseBookmark, interactiveText, isExerciseOver, inputValue: "", onExampleUpdated: () => {} };
}

export default {
  title: "Exercises/ClozeContextWithExchange",
  component: ClozeContextWithExchange,
  loaders: [({ args }) => ({ props: exerciseProps(args) })],
  render: ({ canTypeInline }, { loaded: { props } }) => (
    <APIContext.Provider value={FAKE_API}>
      <UserContext.Provider value={{ userDetails: { id: 1 } }}>
        <Exercise style={{ maxWidth: 375 }}>
          <ClozeContextWithExchange {...props} canTypeInline={canTypeInline} />
        </Exercise>
      </UserContext.Provider>
    </APIContext.Provider>
  ),
};

// The comma follows the answer's last word, and has to stay with the slot.
const WEAPON = {
  sentence: "Soldaten bærer et våben , når han er på vagt .",
  from: "et våben",
  to: "a weapon",
};

export const CommaAfterSlot = { args: { ...WEAPON, isExerciseOver: false } };

export const TypedAnswer = { args: { ...WEAPON, isExerciseOver: false, canTypeInline: true } };

export const Answered = { args: { ...WEAPON, isExerciseOver: true } };
