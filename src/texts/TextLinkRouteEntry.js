import { useContext, useEffect, useState } from "react";
import { Redirect, useParams } from "react-router-dom";

import { APIContext } from "../contexts/APIContext";
import { UserContext } from "../contexts/UserContext";
import ErrorDialog from "../components/ErrorDialog";
import LoadingAnimation from "../components/LoadingAnimation";
import PublicSharedArticlePage from "../reader/publicArticle/PublicSharedArticlePage";
import { PrivateRouteWithLayout } from "../PrivateRouteWithLayout";
import strings from "../i18n/definitions";

// /text/<code>: a short text a learner shared. Without an account: the public
// page. Logged in: the text joins the reader's own list and opens in the text
// reader, so the words they tap are theirs.
export default function TextLinkRouteEntry() {
  const { session } = useContext(UserContext);
  const { code } = useParams();
  if (!session) return <PublicSharedArticlePage link={code} view="text" />;
  // The private route: it sends an account whose email isn't confirmed to do that first
  return <PrivateRouteWithLayout path="/text/:code" component={KeepAndOpenText} />;
}

function KeepAndOpenText() {
  const api = useContext(APIContext);
  const { code } = useParams();
  const [textId, setTextId] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    let current = true;
    setTextId(null);
    setError(null);
    api
      .addShortTextFromLink(code)
      .then((id) => current && setTextId(id))
      .catch((e) => current && setError(e.status === 404 ? strings.sharedTextGone : strings.couldNotReadText));
    return () => {
      current = false;
    };
  }, [api, code]);

  if (error) {
    return (
      <ErrorDialog
        title={strings.couldNotOpenSharedText}
        message={error}
        onBack={() => window.location.replace("/")}
        backLabel={strings.goToZeeguu}
      />
    );
  }
  if (!textId) return <LoadingAnimation specificStyle={{ minHeight: "70vh", justifyContent: "center" }} />;
  return <Redirect to={`/texts/read?id=${textId}`} />;
}
