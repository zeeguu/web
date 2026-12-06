// At A0 the learner drills their own role in the dialogue. Who they speak as is
// theirs to say, never guessed from their name. There is no "either": in
// languages where the words depend on the speaker's gender (French, Bulgarian…)
// it made the learner's gender change from one lesson to the next. Stored as the
// audio_lesson_character user preference; old app versions may still have
// stored "either", which counts as not chosen. Only A0 lessons use it: above A0
// a dialogue may be heard by other learners too, so it has no role of theirs.
export const CHARACTERS = [
  { value: "man", label: "A man" },
  { value: "woman", label: "A woman" },
];

export const isCharacter = (value) => CHARACTERS.some((c) => c.value === value);
