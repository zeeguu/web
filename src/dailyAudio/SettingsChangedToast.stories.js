import { fn } from "storybook/test";
import SettingsChangedToast from "./SettingsChangedToast";

// As it shows inside the app's toast (react-toastify), here on a toast-like card
export default {
  title: "Audio lessons/SettingsChangedToast",
  component: SettingsChangedToast,
  args: { onRegenerate: fn(), closeToast: fn() },
  decorators: [
    (Story) => (
      <div
        style={{
          maxWidth: "320px",
          padding: "14px 16px",
          borderRadius: "6px",
          background: "var(--bg-primary)",
          color: "var(--text-primary)",
          boxShadow: "0 1px 10px rgba(0, 0, 0, 0.1)",
          fontFamily: "sans-serif",
        }}
      >
        <Story />
      </div>
    ),
  ],
};

// Today's regeneration is left: offered
export const RegenerationLeft = { args: { canRegenerate: true } };

// Used today, or nothing to regenerate: just the sentence
export const NoRegenerationLeft = { args: { canRegenerate: false } };
