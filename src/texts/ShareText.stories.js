import { userEvent, within } from "storybook/test";
import { APIContext } from "../contexts/APIContext";
import ShareText from "./ShareText";

export default {
  title: "Buttons/ShareText",
  component: ShareText,
  args: { textId: 1, language: "ro" },
  parameters: { getLink: () => Promise.resolve("k3Xq9pLm2a") },
  decorators: [
    (Story, { parameters }) => (
      <APIContext.Provider value={{ getShortTextLink: parameters.getLink }}>
        <Story />
      </APIContext.Provider>
    ),
  ],
};

async function openDialog({ canvasElement }) {
  await userEvent.click(within(canvasElement).getByRole("button"));
}

export const Default = {};

export const Opened = { play: openDialog };

export const NoLink = {
  parameters: { getLink: () => Promise.reject(new Error("offline")) },
  play: openDialog,
};
