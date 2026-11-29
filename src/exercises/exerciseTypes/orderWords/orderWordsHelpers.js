import { removePunctuation, tokenize } from "../../../utils/text/preprocessing";

export function removeEmptyTokens(tokenList) {
  // In some instances, punctuation in the middle results in trailing spaces.
  return tokenList.filter((token) => token !== "");
}

export function getWordsInSentence(sentence) {
  let wordsForExercise = tokenize(removePunctuation(sentence));
  // A lot of articles start with a dash ( - ).
  if (wordsForExercise[0] === "-") wordsForExercise = wordsForExercise.splice(1);
  return removeEmptyTokens(wordsForExercise);
}

export function getWordsFromWordProps(wordPropList) {
  return wordPropList.map((item) => item.word);
}

/*
  Create a word object with the following properties:
    Set by the component:
    - id: int, position in the array
    - word: str, the token string
    - status: str, the class for the object (correct, incorrect)
    - inUse: bool, if the user has used this word
    - isInSentence: bool, if it's part of the original sentence
      (done on the frontend as the API may add repeated words)
    - hasPlaceholders: bool, if it has a placeholder token
    Set by API:
    - feedback: str, clue associated with the error
    - missBefore: bool, if the missing token is before
    - status (Correct, Incorrect, Feedback)
*/
export function initializeWordProps(wordList, sentenceWords) {
  return wordList.map((word, index) => ({
    id: index,
    word,
    status: "",
    inUse: false,
    feedback: "",
    missBefore: false,
    isInSentence: sentenceWords.includes(word),
    hasPlaceholders: false,
  }));
}

export function getWordById(id, list) {
  return list.find((item) => item.id === id) || {};
}

export function setAllInWordsStatus(array, status) {
  for (let i = 0; i < array.length; i++) {
    array[i].status = status;
  }
  return array;
}

export function constructPlaceholderWordProp(id, symbol) {
  return {
    id,
    word: symbol,
    isPlaceholder: true,
    inUse: true,
    status: "placeholder incorrect",
  };
}

export function filterPlaceholders(constructedWordArray, referenceLength) {
  const filtered = constructedWordArray.filter(
    (wordElement) => wordElement.id < referenceLength && wordElement.id >= 0,
  );
  for (let i = 0; i < filtered.length; i++) {
    filtered[i].hasPlaceholders = false;
  }
  return filtered;
}

export function capClueMessages(cluesTextList, overflowMessage) {
  if (cluesTextList.length <= 2) {
    return cluesTextList;
  }
  const capped = cluesTextList.slice(0, 2);
  if (!capped.includes("Please look at the other errors.")) {
    capped.push(overflowMessage);
  }
  return capped;
}
