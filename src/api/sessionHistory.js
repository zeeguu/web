import { Zeeguu_API } from "./classDef";

Zeeguu_API.prototype.getSessionHistory = function (days = 7, callback) {
  this._getJSON(`session_history?days=${days}`, callback);
};

Zeeguu_API.prototype.getSessionHistoryByRange = function (fromDate, toDate, callback, onError) {
  const params = new URLSearchParams({
    from_date: fromDate,
    to_date: toDate,
  });
  this._getJSON(`session_history?${params.toString()}`, callback, { onError });
};

// Start time and duration of each session, without its details: light enough
// for the weekly chart's months.
Zeeguu_API.prototype.getActivityTime = function (fromDate, toDate, callback, onError) {
  const params = new URLSearchParams({
    from_date: fromDate,
    to_date: toDate,
  });
  this._getJSON(`activity_time?${params.toString()}`, callback, { onError });
};

// The days the daily goal was reached, each with the goal it was reached
// with, and the current and longest streak: the day calendar's rings.
Zeeguu_API.prototype.getGoalDays = function (fromDate, toDate, callback, onError) {
  const params = new URLSearchParams({
    from_date: fromDate,
    to_date: toDate,
  });
  this._getJSON(`goal_days?${params.toString()}`, callback, { onError });
};
