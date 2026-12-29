import { useContext, useEffect, useState } from "react";
import { Redirect, useParams } from "react-router-dom";

import { APIContext } from "../contexts/APIContext";
import { UserContext } from "../contexts/UserContext";
import ErrorDialog from "../components/ErrorDialog";
import LoadingAnimation from "../components/LoadingAnimation";
import PublicSharedArticlePage from "../reader/publicArticle/PublicSharedArticlePage";
import strings from "../i18n/definitions";

// /text/<code>: a short text a learner shared. Without an account: the public
// page. Logged in: the text joins the reader's own list and opens in the text
// reader, so the words they tap are theirs.
export default function TextLinkRouteEntry() {
  const api = useContext(APIContext);
  const { session } = useContext(UserContext);
  const { code } = useParams();
  const [textId, setTextId] = useState(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!session) return; // the public page resolves the link itself
    let current = true;
    setTextId(null);
    setFailed(false);
    api
      .addShortTextFromLink(code)
      .then((id) => current && setTextId(id))
      .catch(() => current && setFailed(true));
    return () => {
      current = false;
    };
  }, [api, session, code]);

  if (!session) return <PublicSharedArticlePage link={code} view="text" />;
  if (failed) {
    return (
      <ErrorDialog
        title={strings.couldNotOpenSharedText}
        message={strings.sharedTextGone}
        onBack={() => window.location.replace("/")}
        backLabel={strings.goToZeeguu}
      />
    );
  }
  if (!textId) return <LoadingAnimation specificStyle={{ minHeight: "70vh", justifyContent: "center" }} />;
  return <Redirect to={`/texts/read?id=${textId}`} />;
}
