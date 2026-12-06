import { fn } from "storybook/test";
import RoleDialog from "./RoleDialog";

// Before "Generate now" makes an A0 lesson for a learner who never said who
// they speak as

export default {
  title: "Audio Lessons/RoleDialog",
  component: RoleDialog,
  args: { onChosen: fn(), onDismiss: fn() },
};

export const Asking = {
  args: { api: { saveUserPreferences: (prefs, ok) => ok("OK") } },
};

export const SaveFails = {
  args: { api: { saveUserPreferences: (prefs, ok, fail) => fail("HTTP 500") } },
};
