// Reading a photo can take up to half a minute, and the field and the
// direction stay usable meanwhile. If the learner typed something else or
// swapped the direction, the photo's text arrives too late to be wanted: it
// would overwrite their word, or be translated in a direction no longer shown.
export function learnerMovedOn(atStart, now) {
  return atStart.searchWord !== now.searchWord || atStart.direction !== now.direction;
}
