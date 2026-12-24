import { useContext, useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { APIContext } from "../contexts/APIContext";
import { UserContext } from "../contexts/UserContext";
import { setTitle } from "../assorted/setTitle";

import CardPage from "./_pages_shared/CardPage";
import Header from "./_pages_shared/Header";
import PageTitle from "./_pages_shared/PageTitle.sc";
import Main from "./_pages_shared/Main.sc";
import Footer from "./_pages_shared/Footer.sc";
import ButtonContainer from "./_pages_shared/ButtonContainer.sc";
import Button from "./_pages_shared/Button.sc";
import FullWidthErrorMsg from "../components/FullWidthErrorMsg.sc";
import {
  ConsentBody,
  Prompt,
  DomainBadge,
  ScopeList,
  StatusMessage,
  SignedInNote,
} from "./OAuthAuthorize.sc";

const SCOPE_DESCRIPTIONS = {
  read: "Read your Zeeguu words due for practice",
  write: "Add new words and practice results to your Zeeguu account",
};

export default function OAuthAuthorize() {
  const api = useContext(APIContext);
  const { userDetails } = useContext(UserContext);
  const location = useLocation();

  const [info, setInfo] = useState(null);
  const [error, setError] = useState(null);
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [submitting, setSubmitting] = useState(null); // "allow" | "deny" | null

  useEffect(() => {
    setTitle("Connect app to Zeeguu");
  }, []);

  useEffect(() => {
    let cancelled = false;
    setInfo(null);
    setError(null);
    setIsAnonymous(false);

    api
      .getOAuthAuthorizeInfo(location.search)
      .then(({ status, data }) => {
        if (cancelled) return;
        if (status === 200) {
          setInfo(data);
        } else if (status === 403 && data.error === "anonymous_user") {
          setIsAnonymous(true);
          setError(data.error_description || "Please sign in with a Zeeguu account first.");
        } else {
          setError(data.error_description || data.error || "Invalid authorization request.");
        }
      })
      .catch(() => {
        if (!cancelled) {
          setError("Could not reach Zeeguu. Please try again.");
        }
      });

    return () => {
      cancelled = true;
    };
  }, [api, location.search]);

  async function handleDecision(decision) {
    setSubmitting(decision);
    setError(null);
    try {
      const { status, data } = await api.submitOAuthDecision(location.search, decision);
      if (status === 200 && data.redirect_url) {
        window.location.assign(data.redirect_url);
        return;
      }
      setSubmitting(null);
      setError(data.error_description || data.error || "Authorization failed.");
    } catch {
      setSubmitting(null);
      setError("Could not reach Zeeguu. Please try again.");
    }
  }

  return (
    <CardPage pageWidth={"narrow"} isBackgroundFixed={true}>
      <Header>
        <PageTitle>{info ? `Connect ${info.client_name}` : "Connect app to Zeeguu"}</PageTitle>
      </Header>

      <Main>
        {error && <FullWidthErrorMsg>{error}</FullWidthErrorMsg>}

        {isAnonymous && (
          <ButtonContainer className={"padding-medium"}>
            <Button
              type="button"
              className="full-width-btn"
              onClick={() => {
                window.location.assign(
                  `/log_in?redirectLink=${encodeURIComponent(window.location.href)}`,
                );
              }}
            >
              Sign in with a Zeeguu account
            </Button>
          </ButtonContainer>
        )}

        {!info && !error && <StatusMessage>Verifying app details...</StatusMessage>}

        {info && (
          <ConsentBody>
            <Prompt>
              <strong>{info.client_name}</strong>{" "}
              <DomainBadge>{info.client_domain}</DomainBadge> wants access to your Zeeguu account:
            </Prompt>

            <ScopeList>
              {info.scopes.map((scope) => (
                <li key={scope}>{SCOPE_DESCRIPTIONS[scope] || scope}</li>
              ))}
            </ScopeList>

            <ButtonContainer className={"padding-medium"}>
              <Button
                type="button"
                className={`full-width-btn${submitting === "allow" ? " pressed loading" : ""}`}
                disabled={submitting !== null}
                onClick={() => handleDecision("allow")}
              >
                {submitting === "allow" ? "Connecting..." : "Allow"}
              </Button>
              <Button
                type="button"
                className="full-width-btn grey"
                disabled={submitting !== null}
                onClick={() => handleDecision("deny")}
              >
                {submitting === "deny" ? "Cancelling..." : "Deny"}
              </Button>
            </ButtonContainer>
          </ConsentBody>
        )}
      </Main>

      <Footer>
        {userDetails?.email && (
          <SignedInNote className="centered">
            Signed in as <strong>{userDetails.email}</strong>
          </SignedInNote>
        )}
      </Footer>
    </CardPage>
  );
}
