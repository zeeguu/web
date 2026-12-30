import { useContext, useEffect, useMemo, useRef, useState } from "react";
import { useHistory } from "react-router-dom";
import styled from "styled-components";
import { Capacitor } from "@capacitor/core";

import { APIContext } from "../../contexts/APIContext";
import { SystemLanguagesContext } from "../../contexts/SystemLanguagesContext";
import useFunnelStep from "../../hooks/useFunnelStep";
import LoadingAnimation from "../../components/LoadingAnimation";
import KioskLayout from "../../kiosk/KioskLayout";
import ArticleStatInfo from "../../components/ArticleStatInfo";
import ChoiceModal from "../../components/modal_shared/ChoiceModal";
import Button from "../../pages/_pages_shared/Button.sc";
import { zeeguuOrange } from "../../components/colors";
import LocalStorage from "../../assorted/LocalStorage";
import { knownLanguageName, languageName } from "../../utils/misc/languageCodeToName";
import strings from "../../i18n/definitions";
import { setTitle } from "../../assorted/setTitle";
import { TranslatableText } from "../TranslatableText";
import PublicInteractiveText from "../PublicInteractiveText";
import * as s from "../ArticleReader.sc";
import {
  FREE_WORDS,
  createWordMeter,
  pickTranslationTarget,
  rememberPendingSharedArticle,
  summaryLevelPills,
} from "./publicReaderLogic";
import PillSelector from "../../components/PillSelector";
import { androidAppUrl, iosAppUrl } from "../../utils/misc/appStoreLinks";
import { SummaryLabel } from "../../articles/ArticlePreviewOverlay.sc";

const TARGET_KEY = "public_reader_translate_to";

const TopBar = styled.header`
  max-width: 768px;
  margin: 0 auto;
  padding: 16px 16px 20px;
  display: flex;
  justify-content: space-between;
  align-items: center;
`;

const Brand = styled.a`
  font-weight: 700;
  font-size: 1.4rem;
  color: ${zeeguuOrange};
  text-decoration: none;
`;

const LogInLink = styled.button`
  background: none;
  border: none;
  color: var(--text-secondary);
  font-size: 1rem;
  cursor: pointer;
  text-decoration: underline;
  text-underline-offset: 3px;
`;

const JoinBar = styled.div`
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 10;
  background: var(--bg-secondary);
  border-top: 1px solid var(--border-color);
  box-shadow: 0 -2px 12px var(--shadow-color);
  padding: 12px 16px calc(12px + env(safe-area-inset-bottom, 0px));
`;

const JoinBarRow = styled.div`
  max-width: 768px;
  margin: 0 auto;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
`;

const TapHint = styled.div`
  color: var(--text-secondary);
  font-size: 0.95rem;
  line-height: 1.4;

  select {
    font: inherit;
    color: var(--text-primary);
    background: transparent;
    border: none;
    border-bottom: 1px dashed var(--text-secondary);
    padding: 0 2px;
    cursor: pointer;
  }
`;

const StoreLinks = styled.div`
  margin-top: 1em;
  font-size: 0.95rem;
  color: var(--text-secondary);

  a {
    color: ${zeeguuOrange};
    font-weight: 600;
  }
`;

const TargetQuestion = styled.div`
  margin-bottom: 1em;
  font-weight: 600;

  select {
    font: inherit;
    color: var(--text-primary);
    background: var(--bg-secondary);
    border: 1px solid var(--border-color);
    border-radius: 6px;
    padding: 0.2em 0.4em;
  }
`;

const ErrorCard = styled.div`
  max-width: 640px;
  margin: 48px auto;
  padding: 0 16px;
  text-align: center;
  color: var(--text-secondary);
`;

// Room for the fixed JoinBar so it never covers the last paragraph.
const JoinBarSpacer = styled.div`
  height: 140px;
`;

const LevelPills = styled.div`
  margin: 0.4rem 0 1rem;
`;

// Account-less reading of a shared article: the whole text, a handful of free
// word translations, then an invitation to sign up or get the app. The article
// analogue of PublicSharedLessonPage; see the API's endpoints/public_article.py.
//
// view="summary": the article's AI summary instead of its text, at `level`,
// (/read/<code>/summary). The way out to the full article is the Source link
// at the top: opening it isn't what the page is for.
// view="text": a short text a learner shared (/text/<code>), under a title
// that only says its language; it has none of its own.
//
// Summary: pills switch between the levels the summary is stored at; the one chosen is
// the level suggested at sign-up.
export default function PublicSharedArticlePage({ link, view = "article", level = null }) {
  const isSummary = view === "summary";
  const isText = view === "text";
  const api = useContext(APIContext);
  // A visitor can have the words translated into any native language the API
  // offers. Read through a ref at tap time, like the target, because the list
  // can arrive after the text is built.
  const { sortedSystemLanguages } = useContext(SystemLanguagesContext);
  const targetLanguages = sortedSystemLanguages?.native_languages || [];
  const targetCodesRef = useRef([]);
  targetCodesRef.current = targetLanguages.map((l) => l.code);
  const history = useHistory();
  const isNativeApp = Capacitor.isNativePlatform();
  useFunnelStep(isText ? "shared_text" : isSummary ? "shared_summary" : "shared_article");

  // A short text can be a private message: not for search engines, wherever
  // its link ends up.
  useEffect(() => {
    if (!isText) return;
    const robots = document.createElement("meta");
    robots.name = "robots";
    robots.content = "noindex";
    document.head.appendChild(robots);
    return () => robots.remove();
  }, [isText]);

  const [article, setArticle] = useState(null);
  const [error, setError] = useState(null);
  const [wall, setWall] = useState(null); // null | "limit" | "rate"
  const [remaining, setRemaining] = useState(FREE_WORDS);
  // Translation language: null until the visitor picks one. The first tap asks
  // (askingTarget holds that tap's continuation); the choice is remembered.
  const [target, setTarget] = useState(null);
  const targetRef = useRef(null);
  const [askingTarget, setAskingTarget] = useState(null); // { onChosen, onCancelled } | null
  const [draftTarget, setDraftTarget] = useState("");

  const meterRef = useRef(null);
  if (!meterRef.current) meterRef.current = createWordMeter(window.localStorage);

  // A new link starts blank; a new level keeps the page up until its summary
  // arrives, so switching levels doesn't flash the loading screen.
  useEffect(() => {
    setArticle(null);
  }, [link, view]);

  useEffect(() => {
    setError(null);
    const load = isText
      ? (onLoaded, onError) => api.getPublicShortText(link, onLoaded, onError)
      : isSummary
      ? (onLoaded, onError) => api.getPublicArticleSummary(link, level, onLoaded, onError)
      : (onLoaded, onError) => api.getPublicArticle(link, onLoaded, onError);
    load(
      (data) => {
        setArticle(data);
        let stored = null;
        try {
          stored = window.localStorage.getItem(TARGET_KEY);
        } catch {
          // storage blocked
        }
        const remembered = stored && stored !== data.language ? stored : null;
        targetRef.current = remembered;
        setTarget(remembered);
      },
      (e) =>
        setError(
          !isText
            ? "This article isn't available."
            : e?.status === 404
            ? strings.sharedTextGone
            : strings.couldNotReadText,
        ),
    );
    setRemaining(meterRef.current.remaining());
  }, [api, link, view, level]);

  // A short text is titled at render, not when it loads: on a first visit the
  // names of the languages can arrive after the text.
  const textLanguage = isText && knownLanguageName(article?.language);
  const title = !isText
    ? article?.title
    : textLanguage
    ? strings.formatString(strings.sharedTextTitle, textLanguage)
    : strings.sharedText;
  useEffect(() => {
    if (article) setTitle(title);
  }, [article, title]);

  // The target is read through a ref at tap time, so choosing or changing it
  // doesn't rebuild the text and throw away the translations already shown.
  const { interactiveTitle, interactiveFragments } = useMemo(() => {
    if (!article) return {};
    const meter = {
      allow: (text) => {
        const ok = meterRef.current.allow(text);
        setRemaining(meterRef.current.remaining());
        return ok;
      },
      remaining: () => meterRef.current.remaining(),
      onBlocked: (reason) => setWall(reason),
    };
    const common = {
      api,
      link,
      language: article.language,
      getTargetLanguage: () => targetRef.current,
      askTarget: (onChosen, onCancelled) => {
        const suggestion = pickTranslationTarget(
          navigator.languages || [navigator.language],
          article.language,
          targetCodesRef.current,
        );
        setDraftTarget(suggestion || "");
        setAskingTarget({ onChosen, onCancelled });
      },
      meter,
      sourceId: article.source_id,
      zeeguuSpeech: { language: article.language },
    };
    if (isText) {
      return {
        interactiveFragments: [
          new PublicInteractiveText({
            ...common,
            part: article.part,
            tokenizedParagraphs: article.tokenized_paragraphs,
            translateAt: (toLang, position) => api.publicTranslateWordInText(link, toLang, position),
          }),
        ],
      };
    }
    if (isSummary) {
      const summaryText = (tokens, part) =>
        tokens && new PublicInteractiveText({ ...common, part, tokenizedParagraphs: tokens });
      return {
        interactiveTitle: summaryText(article.interactiveTitle?.tokens, article.title_part),
        interactiveFragments: [summaryText(article.interactiveSummary?.tokens, article.summary_part)],
      };
    }
    return {
      interactiveTitle: new PublicInteractiveText({
        ...common,
        tokenizedParagraphs: article.tokenized_title_new.tokens,
        contextIdentifier: article.tokenized_title_new.context_identifier,
      }),
      interactiveFragments: article.tokenized_fragments.map(
        (fragment) =>
          new PublicInteractiveText({
            ...common,
            tokenizedParagraphs: fragment.tokens,
            contextIdentifier: fragment.context_identifier,
            formatting: fragment.formatting,
          }),
      ),
    };
  }, [api, article, link, view]);

  function changeTarget(code) {
    try {
      window.localStorage.setItem(TARGET_KEY, code);
    } catch {
      // storage blocked
    }
    targetRef.current = code;
    setTarget(code);
  }

  function startTranslating() {
    if (!draftTarget) return;
    changeTarget(draftTarget);
    const { onChosen } = askingTarget;
    setAskingTarget(null);
    onChosen();
  }

  function notNow() {
    const { onCancelled } = askingTarget;
    setAskingTarget(null);
    onCancelled();
  }

  // A text's link has nothing after the path; what is there (?source=deeplink,
  // ?fbclid=) was added on the way.
  const here = window.location.pathname + (isText ? "" : window.location.search);

  function signUp() {
    api.funnelEvent("shared_article_signup_clicked", { language: article?.language });
    rememberPendingSharedArticle(window.localStorage, here);
    // A friend's link is the invitation; the invite-code screen is for
    // teachers' and researchers' codes, so skip straight to languages with
    // the article's language preselected.
    LocalStorage.setInviteCode("");
    const params = new URLSearchParams({ selected_language: article?.language || "" });
    if (target) params.set("translation_language", target);
    if (isSummary && article?.shown_level) params.set("cefr_level", article.shown_level);
    history.push(`/language_preferences?${params}`);
  }

  function logIn() {
    api.funnelEvent("shared_article_login_clicked");
    rememberPendingSharedArticle(window.localStorage, here);
    history.push(`/log_in?redirectLink=${encodeURIComponent(window.location.href)}`);
  }

  const topBar = (
    <TopBar>
      <Brand href="/">Zeeguu</Brand>
      <LogInLink onClick={logIn}>Log in</LogInLink>
    </TopBar>
  );

  if (error) {
    return (
      <KioskLayout>
        {topBar}
        <ErrorCard>
          <h2>{isText ? strings.couldNotOpenSharedText : "Could not open this article"}</h2>
          <p>{error}</p>
          <Button onClick={() => history.push("/")}>Discover Zeeguu</Button>
        </ErrorCard>
      </KioskLayout>
    );
  }

  if (!article || !interactiveFragments) {
    return (
      <KioskLayout>
        {topBar}
        <LoadingAnimation specificStyle={{ minHeight: "60vh", justifyContent: "center" }} />
      </KioskLayout>
    );
  }

  const articleLanguageName = languageName(article.language);

  const targetOptions = targetLanguages
    .filter((l) => l.code !== article.language)
    .map((l) => (
      <option key={l.code} value={l.code}>
        {l.name}
      </option>
    ));

  const wordsLeft = `${remaining} ${remaining === 1 ? "word" : "words"} left`;
  let hint;
  if (remaining === 0) {
    hint = <>Create an account to keep translating words.</>;
  } else if (!target) {
    hint = <>Tap any word to see its translation · {wordsLeft}</>;
  } else {
    hint = (
      <>
        Translating into{" "}
        <select value={target} onChange={(e) => changeTarget(e.target.value)} aria-label="Translate into">
          {targetOptions}
        </select>{" "}
        · {wordsLeft}
      </>
    );
  }

  const targetQuestion = (
    <>
      <TargetQuestion>
        Translate into{" "}
        <select value={draftTarget} onChange={(e) => setDraftTarget(e.target.value)} aria-label="Translate into">
          <option value="" disabled>
            choose a language
          </option>
          {targetOptions}
        </select>
      </TargetQuestion>
      You can translate {FREE_WORDS} words without an account. With one, you can translate every word and practice the
      ones you tap.
    </>
  );

  const storeLinks = !isNativeApp && (
    <StoreLinks>
      Or get the app for{" "}
      <a href={iosAppUrl("shared_article")} target="_blank" rel="noopener noreferrer">
        iPhone
      </a>{" "}
      ·{" "}
      <a href={androidAppUrl("shared_article")} target="_blank" rel="noopener noreferrer">
        Android
      </a>
    </StoreLinks>
  );

  const wallMessage = (
    <>
      {wall === "rate" ? "Lots of people are translating right now. " : `You have translated ${FREE_WORDS} words. `}
      Create a Zeeguu account to translate every word, practice the ones you tapped, and get {articleLanguageName} news
      at your level.
      {storeLinks}
    </>
  );

  // A summary text may come without tokens (an old row): show it plain.
  const translatable = (interactiveText, plain, key) =>
    interactiveText ? (
      <TranslatableText key={key} interactiveText={interactiveText} translating={true} pronouncing={false} />
    ) : (
      plain
    );
  const titleText = translatable(interactiveTitle, title);
  const bodyText = isSummary
    ? translatable(interactiveFragments[0], article.summary)
    : interactiveFragments.map((interactiveText, index) => translatable(interactiveText, null, index));

  const { options: levelOptions, selected: selectedLevel } = summaryLevelPills(
    article.levels,
    article.summary_part,
    article.shown_level,
  );
  function changeLevel(value) {
    const { level: chosen } = levelOptions.find((option) => option.value === value);
    api.funnelEvent("shared_summary_level_changed", { from: article.shown_level, to: chosen });
    const query = chosen ? `?level=${encodeURIComponent(chosen)}` : "";
    history.replace(`/read/${link}/summary${query}`);
  }
  // Only worth showing with something to switch to.
  const levelPills = isSummary && levelOptions.length > 1 && (
    <LevelPills>
      <PillSelector
        options={levelOptions}
        selectedValue={selectedLevel}
        onChange={changeLevel}
        label="Level"
        equalWidth={false}
      />
    </LevelPills>
  );

  // KioskLayout: the app's scroll container without its navigation — the
  // document itself doesn't scroll (index.css sets #root overflow: hidden).
  return (
    <KioskLayout>
      {topBar}
      {askingTarget && (
        <ChoiceModal
          title="Tap any word to see its translation"
          message={targetQuestion}
          primaryLabel="Start translating"
          secondaryLabel="Not now"
          secondaryAsLink
          onPrimary={startTranslating}
          onSecondary={notNow}
        />
      )}
      {wall && (
        <ChoiceModal
          title="Keep reading with Zeeguu"
          message={wallMessage}
          primaryLabel="Create account"
          secondaryLabel="I already have an account"
          secondaryAsLink
          onPrimary={signUp}
          onSecondary={logIn}
          onCancel={() => setWall(null)}
        />
      )}

      <s.ArticleReader>
        <div id="text">
          <h1>{titleText}</h1>
          {!isText && (
            <s.ArticleInfoContainer>
              <ArticleStatInfo articleInfo={article} />
            </s.ArticleInfoContainer>
          )}

          {article.img_url && (
            <s.ArticleImgContainer>
              <s.ArticleImg alt="" src={article.img_url} />
            </s.ArticleImgContainer>
          )}

          {isSummary && <SummaryLabel>AI summary</SummaryLabel>}
          {levelPills}
          <s.MainText>{bodyText}</s.MainText>
        </div>
        <JoinBarSpacer />
      </s.ArticleReader>

      <JoinBar>
        <JoinBarRow>
          <TapHint>{hint}</TapHint>
          <Button className="small" onClick={signUp}>
            Create account
          </Button>
        </JoinBarRow>
      </JoinBar>
    </KioskLayout>
  );
}
