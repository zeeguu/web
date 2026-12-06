import { useState } from "react";
import ClearableInput from "./ClearableInput";

// A text field that grows with what is typed, with an ⓧ to clear it
function Field({ initial, placeholder }) {
  const [value, setValue] = useState(initial);
  return (
    <div style={{ width: 300 }}>
      <ClearableInput
        value={value}
        placeholder={placeholder}
        onChange={(e) => setValue(e.target.value)}
        onClear={() => setValue("")}
      />
    </div>
  );
}

export default {
  title: "Components/ClearableInput",
  component: ClearableInput,
  render: (args) => <Field {...args} />,
};

// Empty: one line, the placeholder
export const Empty = { args: { initial: "", placeholder: "Or write your own…" } };

export const Filled = { args: { initial: "importance of sleep", placeholder: "" } };

// Grows to fit, line by line
export const Long = {
  args: { initial: "Talking to a nine year old about their birthday party and the friends they invited", placeholder: "" },
};
