// The phone's share sheet for a link, or the clipboard where there is none.
//
// navigator.share must be invoked synchronously within the tap to keep the
// user activation iOS requires, so callers must already have the url: nothing
// may be awaited before getting here.
export function shareOrCopyUrl(url, title, { onCopied, promptText }) {
  if (navigator.share) {
    return navigator.share({ title, url }).catch((e) => {
      if (e?.name === "AbortError") return; // closed the share sheet
      return copyUrl(url, { onCopied, promptText });
    });
  }
  return copyUrl(url, { onCopied, promptText });
}

function copyUrl(url, { onCopied, promptText }) {
  if (navigator.clipboard?.writeText) {
    return navigator.clipboard.writeText(url).then(onCopied, () => window.prompt(promptText, url));
  }
  window.prompt(promptText, url);
}
