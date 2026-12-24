import { fn } from "storybook/test";
import CloseIconButton from "../components/CloseIconButton";
import LessonPlayerCard from "./LessonPlayerCard";

export default {
  title: "Audio lessons/LessonPlayerCard",
  component: LessonPlayerCard,
  args: {
    title: "A Couple Debates What Makes Their Life Meaningful",
    metadata: (
      <>
        Language: <b>Danish</b> · Topic: <b>Meaning of life</b>
      </>
    ),
    audioProps: { src: "", language: "da" },
  },
};

// A shared lesson opened in the app
export const SharedInTheApp = {
  args: { headerAction: <CloseIconButton onClick={fn()} ariaLabel="Close shared lesson" /> },
};
