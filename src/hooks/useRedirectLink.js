import redirect from "../utils/routing/routing";
import LocalStorage from "../assorted/LocalStorage";

/* This custom hook is meant to be used for redirecting
on pages that should support redirect links */
export default function useRedirectLink() {
  function handleRedirectLinkOrGoTo(linkToRedirect) {
    // Read now, not when the app started: "Log in" on a shared article or text
    // adds the link without a page load.
    const redirectLink = new URLSearchParams(window.location.search).get("redirectLink");
    if (redirectLink) {
      redirect(redirectLink);
    } else {
      // Check if there's a previously visited page to return to
      const lastVisitedPage = LocalStorage.getLastVisitedPage();
      if (lastVisitedPage && lastVisitedPage !== linkToRedirect) {
        redirect(lastVisitedPage);
      } else {
        redirect(linkToRedirect);
      }
    }
  }
  return { handleRedirectLinkOrGoTo };
}
