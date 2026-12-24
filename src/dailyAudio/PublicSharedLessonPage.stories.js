import { APIContext } from "../contexts/APIContext";
import PublicSharedLessonPage from "./PublicSharedLessonPage";

const lesson = {
  lesson_id: 1,
  title: "A Couple Debates What Makes Their Life Meaningful",
  lesson_type: "topic",
  canonical_suggestion: "Meaning of life",
  language_code: "da",
  audio_url: "",
};

const withApi = (getSharedAudioLesson) => (Story) => (
  <APIContext.Provider value={{ getSharedAudioLesson }}>
    <Story />
  </APIContext.Provider>
);

export default {
  title: "Audio lessons/PublicSharedLessonPage",
  component: PublicSharedLessonPage,
};

export const Lesson = { decorators: [withApi((id, ok) => ok(lesson))] };

export const NotFound = { decorators: [withApi((id, ok, fail) => fail({ message: "This lesson no longer exists." }))] };
