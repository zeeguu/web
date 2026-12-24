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

        {!info && !error && (
          <p style={{ textAlign: "center", color: "var(--text-secondary)", padding: "1.5rem 0" }}>
            Verifying app details...
          </p>
        )}

        {info && (
          <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
            <p style={{ fontSize: "1.05rem", lineHeight: 1.5, margin: 0 }}>
              <strong>{info.client_name}</strong>{" "}
              <span
                style={{
                  fontFamily: "monospace",
                  background: "var(--bg-secondary)",
                  border: "1px solid var(--border-light)",
                  padding: "2px 8px",
                  borderRadius: "6px",
                  fontSize: "0.95rem",
                }}
              >
                {info.client_domain}
              </span>{" "}
              wants access to your Zeeguu account:
            </p>

            <ul
              style={{
                background: "var(--bg-secondary)",
                border: "1px solid var(--border-light)",
                borderRadius: "10px",
                padding: "0.9rem 1.25rem 0.9rem 2rem",
                margin: 0,
                display: "flex",
                flexDirection: "column",
                gap: "0.5rem",
                lineHeight: 1.45,
              }}
            >
              {info.scopes.map((scope) => (
                <li key={scope}>{SCOPE_DESCRIPTIONS[scope] || scope}</li>
              ))}
            </ul>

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
                style={{ marginTop: "0.6rem" }}
              >
                {submitting === "deny" ? "Cancelling..." : "Deny"}
              </Button>
            </ButtonContainer>
          </div>
        )}
      </Main>

      <Footer>
        {userDetails?.email && (
          <p className="centered" style={{ color: "var(--text-muted)", fontSize: "0.9rem" }}>
            Signed in as <strong>{userDetails.email}</strong>
          </p>
        )}
      </Footer>
    </CardPage>
  );
}
