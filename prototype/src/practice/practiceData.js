import { springCoursePracticeSteps } from "../course/spring-course-practice.js";

export const practiceSteps = springCoursePracticeSteps;

export function findPracticeStep(id) {
  return practiceSteps.find((step) => step.id === id) ?? practiceSteps[0];
}

export function findPracticeStepByPageId(pageId) {
  return practiceSteps.find((step) => step.pageId === pageId) ?? practiceSteps[0];
}

export const command = practiceSteps[0].command;
export const practiceStep = findPracticeStep;

export function practiceOutline(step) {
  return [
    { label: "개념", title: step.concepts.join(" · ") },
    { label: "구현", title: step.heading },
    { label: "직접 확인", title: step.task.join(" · ") },
    { label: "학습 확인", title: step.check.join(" · ") },
  ];
}

export function completedPracticeSteps(recentLearning = []) {
  return recentLearning.flatMap((entry) => {
    const match = /^practice-step-(\d+)$/u.exec(entry.id);
    if (match === null) return [];
    const step = Number(match[1]);
    return practiceSteps.some((candidate) => candidate.id === step) ? [step] : [];
  });
}

export function practiceNoteForRun(runSummary) {
  const summary = runSummary.trim();
  return summary
    ? `실습에서 실행한 검증 결과:\n\n${summary}`
    : "실습에서 실행한 검증 결과를 기록하지 못했습니다.";
}

export const savedNoteText =
  "검증 결과와 코드 변경 이유를 현재 실습과 연결된 위키 문서에 기록합니다.";
