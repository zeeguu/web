import React from "react";
import { PrivateRoute } from "../PrivateRoute";
import * as s from "../components/ColumnWidth.sc";
import { Switch } from "react-router-dom";
import TodayAudio from "./TodayAudio";
import PastLessons from "./PastLessons";

// No tabs: the current lesson is the page. Past lessons are a page of their
// own, reached from a small link under the lesson (TodayAudio) and left with
// a back arrow (PastLessons). Few learners go there, and a "Current | Past
// Lessons" tab bar made the two look equally important.
export default function DailyAudioRouter() {
  return (
    <Switch>
      <s.NarrowColumn>
        <PrivateRoute exact path="/daily-audio" component={TodayAudio} />
        <PrivateRoute exact path="/daily-audio/past-lessons" component={PastLessons} />
      </s.NarrowColumn>
    </Switch>
  );
}
