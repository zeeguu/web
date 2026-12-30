import { WEB_URL } from "../config";
import { shareOrCopyUrl } from "../utils/misc/shareOrCopyUrl";

function shareOrCopyLesson(url, shareTitle) {
  return shareOrCopyUrl(url, shareTitle, {
    onCopied: () => alert("Lesson link copied to clipboard."),
    promptText: "Copy this lesson link:",
  });
}

export function shareLessonLink(api, lessonId, title, shareUuid) {
  const shareTitle = title ? `Zeeguu Audio: ${title}` : "Zeeguu Audio Lesson";

  // Preferred path: the share id is already on the lesson, so we share
  // synchronously and keep the tap's user activation (native sheet on iOS).
  if (shareUuid) {
    return shareOrCopyLesson(`${WEB_URL}/shared-lesson/${shareUuid}`, shareTitle);
  }

  // Legacy fallback for lessons created before share_uuid was guaranteed:
  // fetching the id first loses activation, so iOS may fall back to clipboard.
  return api
    .createLessonShareLink(lessonId)
    .then(({ share_uuid }) =>
      shareOrCopyLesson(`${WEB_URL}/shared-lesson/${share_uuid}`, shareTitle),
    )
    .catch(() => alert("Could not create share link. Please try again."));
}
