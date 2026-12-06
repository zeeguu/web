import React, { useLayoutEffect, useRef } from "react";
import styled from "styled-components";
import CancelIcon from "@mui/icons-material/Cancel";

const Wrapper = styled.div`
  position: relative;
  width: 100%;
  display: flex;
  align-items: center;
`;

const StyledInput = styled.textarea`
  width: 100%;
  padding: 12px 32px 12px 12px;
  border: 1px solid var(--border-light);
  border-radius: 4px;
  font-size: 16px;
  font-family: inherit;
  color: var(--text-primary);
  background-color: var(--bg-secondary);
  text-align: left;
  resize: none;
  field-sizing: content;
  /* The height set below includes padding and border */
  box-sizing: border-box;
`;

const ClearBtn = styled.span`
  position: absolute;
  right: 8px;
  top: 8px;
  cursor: pointer;
  color: var(--text-secondary);
  font-size: 18px;
  display: flex;
`;

export default function ClearableInput({
  value,
  onChange,
  onClear,
  placeholder,
  maxLength,
  tabIndex,
  rows = 1,
  ...props
}) {
  const inputRef = useRef(null);

  // Auto-grow the textarea to fit its content. CSS `field-sizing: content`
  // covers modern Chrome/Safari, but older WebViews (e.g. iOS 16 Capacitor)
  // need this fallback so the field expands when the value wraps to
  // multiple visual lines.
  useLayoutEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = "auto";
    // scrollHeight has the padding but not the border
    el.style.height = `${el.scrollHeight + el.offsetHeight - el.clientHeight}px`;
  }, [value]);

  return (
    <Wrapper>
      <StyledInput
        ref={inputRef}
        rows={rows}
        placeholder={placeholder}
        maxLength={maxLength}
        value={value}
        tabIndex={tabIndex}
        onChange={onChange}
        {...props}
      />
      {value && (
        <ClearBtn
          onClick={() => {
            onClear?.();
            inputRef.current?.focus();
          }}
        >
          <CancelIcon fontSize="inherit" />
        </ClearBtn>
      )}
    </Wrapper>
  );
}
