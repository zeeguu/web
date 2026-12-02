import { fn } from "storybook/test";
import TurnstileWidget from "./TurnstileWidget";

export default {
  title: "Onboarding/TurnstileWidget",
  component: TurnstileWidget,
  args: { onToken: fn() },
};

// Renders nothing when VITE_TURNSTILE_SITE_KEY is unset (local dev / Storybook).
export const DisabledWithoutSiteKey = {};
