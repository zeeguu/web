import React from "react";
import styled from "styled-components";
import { Dialog } from "../components/DialogWrapper";
import Button from "../pages/_pages_shared/Button.sc";
import { zeeguuOrange } from "../components/colors";

// The Listen page's settings dialogs (Lesson type, Schedule, Pace): a small
// card over the page, its title in orange, the settings, and, for those that
// save at a tap, a Close button. The title is also the dialog's name for
// screen readers.
//
// close: show the Close button (a dialog with its own buttons leaves it out)

// && over DialogWrapper's Content, whose white background and padding are
// for the other dialogs
const Card = styled(Dialog)`
  && {
    background: var(--card-bg);
    color: var(--text-primary);
    border-radius: 16px;
    width: min(86vw, 330px);
    padding: 1.5rem;
    border: 1px solid rgba(255, 255, 255, 0.14);
    box-shadow: 0 16px 48px rgba(0, 0, 0, 0.6);
  }
`;

const Title = styled.h2`
  margin: 0 0 16px;
  font-size: 1.25rem;
  color: ${zeeguuOrange};
`;

const CloseRow = styled.div`
  margin-top: 24px;
`;

export default function SettingsDialog({ title, onDismiss, close = false, children }) {
  return (
    <Card onDismiss={onDismiss} aria-label={title}>
      <Title>{title}</Title>
      {children}
      {close && (
        <CloseRow>
          <Button className="full-width-btn small grey" onClick={onDismiss}>
            Close
          </Button>
        </CloseRow>
      )}
    </Card>
  );
}
