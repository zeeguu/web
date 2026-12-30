import { fn } from "storybook/test";
import LanguageOptionLabel from "./LanguageOptionLabel";

// One row of the language list
export default {
  title: "Streak/LanguageOptionLabel",
  component: LanguageOptionLabel,
  args: { languageName: "Danish", streak: 6, practiced: false, cefrLevelValue: "3", onCefrLevelChange: fn() },
  decorators: [
    (Story) => (
      <div style={{ display: "flex", alignItems: "center", maxWidth: "20rem", color: "var(--text-primary)" }}>
        <Story />
      </div>
    ),
  ],
};

// Today's goal is met: the flame is lit
export const DoneToday = { args: { practiced: true } };

// The current language, with study left today
export const StudyLeftToday = { args: { msToStreak: 120_000 } };

export const NotStudiedToday = {};

export const NoStreak = { args: { streak: 0 } };
