import { RaisedCard } from "./RaisedCard.sc";

export default {
  title: "Containers/RaisedCard",
  component: RaisedCard,
};

export const Default = { render: () => <RaisedCard>What the page is about</RaisedCard> };

// One of many, side by side
export const Small = {
  render: () => (
    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem" }}>
      {["Reading", "Exercises", "Listening", "Friends"].map((each) => (
        <RaisedCard key={each} $small>
          {each}
        </RaisedCard>
      ))}
    </div>
  ),
};
