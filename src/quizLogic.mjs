/**
 * Pure answer-resolution logic for the prototype quiz.
 * This module deliberately has no DOM, window, or platform dependencies.
 */
export function evaluateChoice(question, choiceIndex) {
  if (!question || !Array.isArray(question.answers) || question.answers.length !== 4) {
    throw new TypeError("A quiz question must contain exactly four answers.");
  }
  if (!Number.isInteger(question.correctIndex) || question.correctIndex < 0 || question.correctIndex > 3) {
    throw new TypeError("The correct answer index must be between 0 and 3.");
  }
  if (!Number.isInteger(choiceIndex) || choiceIndex < 0 || choiceIndex > 3) {
    throw new RangeError("The selected answer index must be between 0 and 3.");
  }

  const correct = choiceIndex === question.correctIndex;
  return {
    correct,
    explanation: correct
      ? question.correctExplanation
      : question.explanations[choiceIndex]
  };
}
