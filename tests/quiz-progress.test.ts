import { lstat, mkdtemp, mkdir, readFile, readdir, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createJobService, fixtureVaultPath } from "@study-builder/core";

let root: string;
beforeEach(async () => { root = await mkdtemp(join(tmpdir(), "study-quiz-progress-")); });
afterEach(async () => { await rm(root, { recursive: true, force: true }); });

async function publishedJob() {
  const service = createJobService({ root });
  const { id } = await service.createJob({ topic: "msa", vault: fixtureVaultPath });
  await vi.waitFor(async () => expect((await service.getJob(id)).status).toBe("done"), { timeout: 5000 });
  const book = await service.getTextbook(id);
  const quiz = book.quizzes[0];
  const answers = quiz.items.map(({ id, correctIndex }) => ({ itemId: id, selectedIndex: correctIndex }));
  const attempts = join(root, id, ".study", "quiz-attempts", id);
  return { id, book, service, quiz, answers, attempts };
}

describe("durable quiz progress", () => {
  it("grades concurrent submissions from independent services and recovers all concept totals", async () => {
    const { id, book, service, quiz, answers, attempts } = await publishedJob();
    const baseline = await service.getProgress(id);
    const sections = book.manifest.chapters.flatMap(({ sections }) => sections);
    expect(baseline.mastery.map(({ conceptId }) => conceptId)).toEqual([...new Set(sections.map(({ conceptId }) => conceptId))]);
    for (const { conceptId, mastery } of sections) {
      expect(baseline.mastery).toContainEqual({ conceptId, baseline: mastery, level: mastery.level, answered: 0, correct: 0 });
    }
    await expect(lstat(attempts)).rejects.toMatchObject({ code: "ENOENT" });

    const wrong = quiz.items.map(({ id, options, correctIndex }) => ({ itemId: id, selectedIndex: (correctIndex + 1) % options.length }));
    const reopened = createJobService({ root });
    const first = await service.submitQuizAnswers(id, quiz.chapterId, { answers: wrong });
    expect(first.score).toBe(0);
    const covered = quiz.items.flatMap(({ conceptIds }) => conceptIds);
    expect(first.mastery.filter(({ conceptId }) => covered.includes(conceptId)).every(({ level }) => level === "unknown")).toBe(true);

    const grades = await Promise.all([
      reopened.submitQuizAnswers(id, quiz.chapterId, { answers: [...answers].reverse() }),
      service.submitQuizAnswers(id, quiz.chapterId, { answers }),
    ]);
    for (const grade of grades) {
      expect(grade.score).toBe(answers.length);
      expect(grade.results.map(({ itemId }) => itemId)).toEqual(answers.map(({ itemId }) => itemId));
    }
    const progress = await createJobService({ root }).getProgress(id);
    for (const original of baseline.mastery) {
      const occurrences = covered.filter((conceptId) => conceptId === original.conceptId).length;
      const expected = occurrences ? { ...original, answered: 3 * occurrences, correct: 2 * occurrences, level: "partial" } : original;
      expect(progress.mastery).toContainEqual(expected);
    }
    expect(await reopened.getTextbook(id)).toEqual(book);
    const files = await readdir(attempts);
    expect(files).toHaveLength(3);
    for (const file of files) {
      expect((await lstat(join(attempts, file))).mode & 0o077).toBe(0);
      expect(JSON.parse(await readFile(join(attempts, file), "utf8"))).toMatchObject({ schemaVersion: 1, quizId: quiz.chapterId });
    }
  });

  it("leaves prior attempts intact when selections are invalid or the stored history is damaged", async () => {
    const { id, service, quiz, answers, attempts } = await publishedJob();
    const valid = await service.submitQuizAnswers(id, quiz.chapterId, { answers });
    expect(valid.mastery.filter(({ answered }) => answered > 0).every(({ level }) => level === "known")).toBe(true);
    const [name] = await readdir(attempts);
    const path = join(attempts, name);
    const original = await readFile(path);
    await expect(service.submitQuizAnswers(id, quiz.chapterId, { answers: [] })).rejects.toMatchObject({ code: "INVALID_ANSWERS" });
    await expect(service.submitQuizAnswers(id, quiz.chapterId, {
      answers: answers.map((answer, index) => index === 0 ? { ...answer, selectedIndex: quiz.items[index].options.length } : answer),
    })).rejects.toMatchObject({ code: "INVALID_ANSWERS" });
    expect(await readdir(attempts)).toEqual([name]);
    expect(await readFile(path)).toEqual(original);

    await writeFile(path, JSON.stringify({ schemaVersion: 1, quizId: "foreign", answers }));
    await expect(service.getProgress(id)).rejects.toMatchObject({ code: "OUTPUT_IO" });
    await expect(service.submitQuizAnswers(id, quiz.chapterId, { answers })).rejects.toMatchObject({ code: "OUTPUT_IO" });
    expect(await readdir(attempts)).toEqual([name]);
  });

  it("rejects a linked attempt directory on reads and submissions", async () => {
    const { id, service, quiz, answers } = await publishedJob();
    const foreign = join(root, "foreign-directory");
    await mkdir(foreign);
    await symlink(foreign, join(root, id, ".study", "quiz-attempts"));
    await expect(service.getProgress(id)).rejects.toMatchObject({ code: "UNSAFE_OUTPUT_PATH" });
    await expect(service.submitQuizAnswers(id, quiz.chapterId, { answers })).rejects.toMatchObject({ code: "UNSAFE_OUTPUT_PATH" });
    expect(await readdir(foreign)).toEqual([]);
  });
});
