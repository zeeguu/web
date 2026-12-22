import { WEB_URL } from "../../config";
import { EXERCISE_TYPES } from "../ExerciseTypeConstants";
import { getExerciseTypeName } from "../exerciseTypes/exerciseTypeNames";

// A link that opens this one exercise (IndividualExercise), for debugging and
// for feedback reports. Exercises over several words list all their bookmarks.
// WEB_URL rather than window.location.origin, which is capacitor://localhost
// in the mobile apps.
export default function exerciseUrl(exerciseType, exerciseBookmarks, selectedBookmark) {
  if (!exerciseType) return "";

  const isMultiBookmark = EXERCISE_TYPES.isMultiBookmarkExercise(exerciseType) && exerciseBookmarks?.length > 1;
  const bookmarks = isMultiBookmark ? exerciseBookmarks : [selectedBookmark].filter(Boolean);
  if (bookmarks.length === 0) return "";

  return `${WEB_URL}/exercise/${getExerciseTypeName(exerciseType)}/${bookmarks.map((b) => b.id).join(",")}`;
}
