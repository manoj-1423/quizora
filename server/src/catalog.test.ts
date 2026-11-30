import assert from 'node:assert/strict'
import { test } from 'node:test'
import { quizzes } from './catalog.js'

test('coding practice quizzes cover every difficulty with timed questions', () => {
  const codingQuizzes = quizzes.filter((quiz) => quiz.category === 'programming' && quiz.title !== 'JavaScript: The Essentials')
  assert.equal(codingQuizzes.length, 6)
  assert.deepEqual(new Set(codingQuizzes.map((quiz) => quiz.difficulty)), new Set(['Easy', 'Medium', 'Hard']))

  for (const quiz of codingQuizzes) {
    assert.ok(quiz.durationInMinutes > 0, `${quiz.title} must have a time limit`)
    assert.ok(quiz.questions.length >= 5, `${quiz.title} must have at least five questions`)
    for (const question of quiz.questions) {
      assert.ok(question.options.some((option) => option.optionId === question.correctOptionId), `${quiz.title} has an invalid correct answer`)
    }
  }
})
