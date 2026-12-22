import ReportExerciseDialog from "./ReportExerciseDialog";

export default {
  title: "Dialogs/ReportExerciseDialog",
  component: ReportExerciseDialog,
};

export const BeforeExercise = {
  render: () => <ReportExerciseDialog open={true} onClose={() => {}} isExerciseOver={false} />,
};

export const AfterExercise = {
  render: () => <ReportExerciseDialog open={true} onClose={() => {}} isExerciseOver={true} />,
};

// In a practice session, where a single word can be dropped from practice
export const AfterExerciseInSession = {
  render: () => (
    <ReportExerciseDialog open={true} onClose={() => {}} isExerciseOver={true} onNotWorthLearning={() => {}} />
  ),
};

// Dev accounts also get a link to this one exercise
export const ForDevs = {
  render: () => (
    <ReportExerciseDialog
      open={true}
      onClose={() => {}}
      isExerciseOver={true}
      exerciseUrl="https://zeeguu.org/exercise/MultipleChoice/1"
    />
  ),
};
