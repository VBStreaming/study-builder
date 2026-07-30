export const practiceSteps = [
  { id: 1, title: "요청 흐름 확인", status: "complete" },
  { id: 2, title: "관련 파일 살펴보기", status: "complete" },
  { id: 3, title: "POST /posts 구현", status: "current" },
  { id: 4, title: "테스트 실행", status: "upcoming" },
  { id: 5, title: "학습서에 기록", status: "upcoming" },
];

export const command = {
  commandId: "post-controller-test",
  display: "./gradlew test --tests '*PostControllerTest'",
  executable: "./gradlew",
  args: ["test", "--tests", "*PostControllerTest"],
};

export function practiceNoteForRun(runSummary) {
  const summary = runSummary.trim();
  return summary
    ? `실습에서 실행한 테스트 결과:\n\n${summary}`
    : "실습에서 실행한 테스트 결과를 기록하지 못했습니다.";
}
