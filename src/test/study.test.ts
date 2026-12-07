import { describe, expect, it } from "vitest";
import { trialStatus, DAILY_ACTIVITIES } from "@/lib/trial";
import { quizScore, quizSchema, cardsSchema, planSchema, studyRequestSchema } from "@/lib/study";

describe("Study tools", () => {
  it("scores correct answers without counting an unanswered question", () => {
    const question = {
      question: "Quanto é 2 + 2?",
      options: ["2", "3", "4", "5"],
      answer: 2,
      explanation: "2 mais 2 é 4.",
    };
    expect(quizScore([question, question, question], { 0: 2, 1: 0 })).toBe(1);
    expect(quizScore([question], { 0: 2 })).toBe(1);
  });
  it("rejects quizzes without four alternatives or a valid correct-answer index", () => {
    const question = {
      question: "2 + 2?",
      options: ["2", "3", "4", "5"],
      answer: 2,
      explanation: "É 4.",
    };
    expect(quizSchema.safeParse({ questions: [question] }).success).toBe(true);
    expect(quizSchema.safeParse({ questions: [{ ...question, options: ["4"] }] }).success).toBe(
      false,
    );
    expect(quizSchema.safeParse({ questions: [{ ...question, answer: 4 }] }).success).toBe(false);
  });
  it("supports teen and adult study levels", () => {
    for (const level of ["fundamental", "medio", "adulto"]) {
      expect(studyRequestSchema.parse({ kind: "quiz", topic: "Matemática", level }).level).toBe(
        level,
      );
    }
    expect(studyRequestSchema.safeParse({ kind: "quiz", topic: "  " }).success).toBe(false);
  });
  it("requires a front and back for revision cards", () => {
    expect(
      cardsSchema.safeParse({ cards: [{ front: "Capital do Brasil?", back: "Brasília" }] }).success,
    ).toBe(true);
    expect(cardsSchema.safeParse({ cards: [{ front: "Capital do Brasil?" }] }).success).toBe(false);
  });
  it("requires weekly tasks in a study plan", () => {
    expect(
      planSchema.safeParse({
        title: "ENEM",
        weeks: [{ week: 1, focus: "Álgebra", tasks: ["Resolver equações"] }],
      }).success,
    ).toBe(true);
    expect(
      planSchema.safeParse({ title: "ENEM", weeks: [{ week: 1, focus: "Álgebra", tasks: [] }] })
        .success,
    ).toBe(false);
  });
});

describe("Student trial rules", () => {
  it("provides exactly 30 days from signup and ends at the boundary", () => {
    const created = "2026-12-07T12:00:00.000Z";
    expect(trialStatus(created, new Date(created))).toEqual({
      endsAt: "2027-01-06T12:00:00.000Z",
      active: true,
      daysLeft: 30,
    });
    expect(trialStatus(created, new Date("2027-01-06T11:59:59.999Z")).active).toBe(true);
    expect(trialStatus(created, new Date("2027-01-06T12:00:00.000Z"))).toEqual({
      endsAt: "2027-01-06T12:00:00.000Z",
      active: false,
      daysLeft: 0,
    });
  });
  it("allows 10 AI activities daily during the trial", () => {
    expect(DAILY_ACTIVITIES).toBe(10);
  });
});
