import { useContext, useEffect, useState } from "react";
import styled from "styled-components";
import { toast } from "react-toastify";
import IosShareRoundedIcon from "@mui/icons-material/IosShareRounded";

import { WEB_URL } from "../config";
import { APIContext } from "../contexts/APIContext";
import Modal from "../components/modal_shared/Modal";
import FullWidthErrorMsg from "../components/FullWidthErrorMsg.sc";
import Button from "../pages/_pages_shared/Button.sc";
import { languageName } from "../utils/misc/languageCodeToName";
import { shareOrCopyUrl } from "../utils/misc/shareOrCopyUrl";
import strings from "../i18n/definitions";

const ShareIconButton = styled.button`
  display: flex;
  padding: 0.5rem;
  background: none;
  border: none;
  color: var(--text-muted);
  cursor: pointer;
`;

const ShareHeading = styled.h2`
  margin: 0 0 0.5rem;
`;

const WhoCanRead = styled.p`
  color: var(--text-secondary);
`;

const LinkArea = styled.div`
  margin-top: 1.25rem;
`;

// Sharing a short text by link (zeeguu.org/text/<code>). The text can be
// someone's private message, so the learner first reads who will be able to
// open it, and there is no link until they ask for one here.
export default function ShareText({ textId, language }) {
  const api = useContext(APIContext);
  const [open, setOpen] = useState(false);
  const [code, setCode] = useState(null);
  const [failed, setFailed] = useState(false);

  // Fetched when the dialog opens, not on "Share link": the share sheet has
  // to open straight from that tap (see shareOrCopyUrl)
  useEffect(() => {
    setCode(null);
    setFailed(false);
    if (!open) return;
    let current = true;
    api
      .getShortTextLink(textId)
      .then((fetched) => current && setCode(fetched))
      .catch(() => current && setFailed(true));
    return () => {
      current = false;
    };
  }, [api, open, textId]);

  function share() {
    shareOrCopyUrl(`${WEB_URL}/text/${code}`, strings.formatString(strings.sharedTextTitle, languageName(language)), {
      onCopied: () => toast.success(strings.linkCopied),
      promptText: strings.copyThisLink,
    });
    setOpen(false);
  }

  return (
    <>
      <ShareIconButton
        type="button"
        aria-label={strings.shareText}
        title={strings.shareText}
        onClick={() => setOpen(true)}
      >
        <IosShareRoundedIcon style={{ fontSize: "1.4rem" }} />
      </ShareIconButton>
      <Modal open={open} onClose={() => setOpen(false)}>
        <ShareHeading>{strings.shareText}</ShareHeading>
        <WhoCanRead>{strings.shareTextWhoCanRead}</WhoCanRead>
        <LinkArea>
          {failed ? (
            <FullWidthErrorMsg>{strings.couldNotMakeLink}</FullWidthErrorMsg>
          ) : (
            <Button type="button" className="small" disabled={!code} $loading={!code} onClick={share}>
              {strings.shareLink}
            </Button>
          )}
        </LinkArea>
      </Modal>
    </>
  );
}
