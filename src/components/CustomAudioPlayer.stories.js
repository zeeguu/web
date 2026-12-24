import { fn } from "storybook/test";
import { LessonTitle } from "../dailyAudio/LessonView.sc";
import CustomAudioPlayer from "./CustomAudioPlayer";

export default {
  title: "Audio lessons/CustomAudioPlayer",
  component: CustomAudioPlayer,
  args: {
    src: "",
    language: "da",
    title: "A Couple Debates What Makes Their Life Meaningful",
    onPlay: fn(),
    onPause: fn(),
    onEnded: fn(),
    onError: fn(),
    onProgressUpdate: fn(),
  },
};

// Its own card: raised off the page, with what is playing above the controls
export const Raised = {
  args: { heading: <LessonTitle>A Couple Debates What Makes Their Life Meaningful</LessonTitle> },
};

// Where the page already draws a card (a previous day's lesson, expanded):
// flat, not a raised card within it
export const Flat = {
  args: { style: { backgroundColor: "transparent", boxShadow: "none" } },
};
