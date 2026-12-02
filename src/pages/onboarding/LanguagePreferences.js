import { useEffect, useContext, useState } from "react";
import { useLocation } from "react-router-dom/cjs/react-router-dom";
import { SystemLanguagesContext } from "../../contexts/SystemLanguagesContext";
import { APIContext } from "../../contexts/APIContext";
import { useHistory } from "react-router-dom/cjs/react-router-dom";
import { Link } from "react-router-dom";

import { setTitle } from "../../assorted/setTitle";

import { scrollToTop } from "../../utils/misc/scrollToTop";
import LocalStorage from "../../assorted/LocalStorage";
import useLanguageChoiceFields from "../../hooks/useLanguageChoiceFields";
import useAnonymousSignup, { isAnonModeEnabled } from "../../hooks/useAnonymousSignup";
import useFunnelStep from "../../hooks/useFunnelStep";
import LanguageChoiceFields from "../../components/LanguageChoiceFields";
import { useCountryQuestions } from "../../components/LanguageCountryFields";
import strings from "../../i18n/definitions";

import CardPage from "../_pages_shared/CardPage";
import Header from "../_pages_shared/Header";
import PageTitle from "../_pages_shared/PageTitle.sc";
import Main from "../_pages_shared/Main.sc";
import Form from "../_pages_shared/Form.sc";
import ButtonContainer from "../_pages_shared/ButtonContainer.sc";
import Button from "../_pages_shared/Button.sc";
import RoundedForwardArrow from "@mui/icons-material/ArrowForwardRounded";
import LoadingAnimation from "../../components/LoadingAnimation";
import TurnstileWidget, { useTurnstileSubmit } from "../../components/TurnstileWidget";
import { levelValueFromCefr } from "../../assorted/cefrLevels";

export default function LanguagePreferences() {
  const history = useHistory();
  const location = useLocation();
  const api = useContext(APIContext);
  const { sortedSystemLanguages } = useContext(SystemLanguagesContext);
  const { isCreatingAccount, createAnonymousAccountAndContinue } = useAnonymousSignup(api, () =>
    history.push("/account_details"),
  );

  function getQueryParam(name) {
    const params = new URLSearchParams(location.search);
    return params.get(name);
  }

  function getInitialLearnedLanguage() {
    const selectedLanguage = getQueryParam("selected_language");
    return selectedLanguage || "";
  }

  const languageChoice = useLanguageChoiceFields({
    learnedLanguage: getInitialLearnedLanguage(),
    // Set when signing up from a shared article, where the visitor already
    // picked the language they want translations in.
    translationLanguage: getQueryParam("translation_language") || undefined,
    // ...and the level they settled on in a shared summary ("A2" -> "2").
    cefrLevel: levelValueFromCefr(getQueryParam("cefr_level")),
  });
  const { learnedLanguage, cefrLevel, translationLanguage } = languageChoice;
  useFunnelStep("language_preferences");

  // Whether there is a step after this one at all.
  const { hasCountryQuestions } = useCountryQuestions(learnedLanguage);
  const showTurnstileHere = isAnonModeEnabled() && !hasCountryQuestions;
  const { handleToken, handleStatusChange, isWaitingForTurnstile, submitWithTurnstile } = useTurnstileSubmit(
    showTurnstileHere,
    (token) => createAnonymousAccountAndContinue(token),
  );

  useEffect(() => {
    setTitle(strings.languagePreferences);
  }, []);

  // The account does not exist yet, so the answers are parked in LocalStorage as
  // they are given: on web this page hands off to /account_details, which reads
  // them back out.
  useEffect(() => {
    LocalStorage.setLearnedLanguage(learnedLanguage);
  }, [learnedLanguage]);

  useEffect(() => {
    LocalStorage.setLearnedCefrLevel(cefrLevel);
  }, [cefrLevel]);

  useEffect(() => {
    LocalStorage.setNativeLanguage(translationLanguage);
  }, [translationLanguage]);

  if (!sortedSystemLanguages) {
    return <LoadingAnimation />;
  }

  function validateAndRedirect(e) {
    e.preventDefault();
    if (!languageChoice.validate()) {
      api.funnelEvent("language_preferences_invalid", {
        missing: [!learnedLanguage && "learned", !cefrLevel && "level", !translationLanguage && "translation"].filter(
          Boolean,
        ),
        same_language: !!learnedLanguage && learnedLanguage === translationLanguage,
      });
      scrollToTop();
      return;
    }
    api.funnelEvent("language_chosen", {
      learned: learnedLanguage,
      level: cefrLevel,
      translation: translationLanguage,
    });

    // A language that divides along national lines gets one more step; the rest
    // go straight on, so most learners never see it.
    if (hasCountryQuestions) {
      history.push("/language_variety_preferences");
      return;
    }

    // On mobile (Capacitor) or web anon mode, create anonymous account and go to interests
    if (isAnonModeEnabled()) {
      submitWithTurnstile();
    } else {
      // Fall back to email account creation page (e.g. ?anon=0)
      history.push("/account_details");
    }
  }

  const inviteCode = LocalStorage.getInviteCode();
  const inviteCodeUrl = learnedLanguage
    ? `/invite_code?selected_language=${encodeURIComponent(learnedLanguage)}`
    : "/invite_code";
  const isBusy = isCreatingAccount || isWaitingForTurnstile;

  return (
    <CardPage pageWidth={"narrow"} isBackgroundFixed={true}>
      <Header>
        <PageTitle>What language would&nbsp;you&nbsp;like&nbsp;to&nbsp;learn?</PageTitle>
      </Header>
      <Main>
        <Form action={""}>
          <LanguageChoiceFields fields={languageChoice} />
          <p className="centered">{strings.youCanChangeLater}</p>
          {showTurnstileHere && <TurnstileWidget onToken={handleToken} onStatusChange={handleStatusChange} />}
          <ButtonContainer className={"padding-medium"}>
            <Button
              type={"submit"}
              className={"full-width-btn"}
              onClick={validateAndRedirect}
              disabled={isBusy}
            >
              {isWaitingForTurnstile ? "Verifying..." : isCreatingAccount ? "Setting up..." : strings.next}{" "}
              {!isBusy && <RoundedForwardArrow />}
            </Button>
          </ButtonContainer>
          <p className="centered">
            {strings.alreadyHaveAccount + " "}
            <Link className="bold underlined-link" to="/log_in">
              {strings.login}
            </Link>
          </p>
          <p className="centered" style={{ fontSize: "0.9rem" }}>
            {inviteCode ? (
              <>
                Invite code applied: <strong>{inviteCode}</strong>{" "}
                <Link className="underlined-link" to={inviteCodeUrl}>
                  Change
                </Link>
              </>
            ) : (
              <>
                Have a class or researcher invite code?{" "}
                <Link className="underlined-link" to={inviteCodeUrl}>
                  Enter it here
                </Link>
              </>
            )}
          </p>
        </Form>
      </Main>
    </CardPage>
  );
}
