import { useState } from 'react'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { vi } from 'vitest'
import { ExitCheck, InlineCheck, QuizSection } from '../QuizSection'
import { fresh, type Study, type UpdateStudy } from '@/types/study'
import type { QuizQuestion } from '@/types/quiz'

vi.mock('@/hooks/useProgress', () => ({ useProgress: () => progress }))

const lessonId = 'linux/shell'
const questions = [
  { id: 'ls', question: 'What does ls do?', correctIndex: 0, explanation: 'ls lists directory contents.' },
  { id: 'cd', question: 'What does cd do?', correctIndex: 1, explanation: 'cd changes the working directory.' },
  { id: 'pwd', question: 'What does pwd do?', correctIndex: 2, explanation: 'pwd prints the current working directory.' },
  { id: 'rm-delayed', question: 'What does rm do?', correctIndex: 3, explanation: 'rm removes files.' },
] satisfies Omit<QuizQuestion, 'options'>[]
const quiz = questions.map<QuizQuestion>(q => ({
  ...q,
  options: ['List files', 'Change directory', 'Print directory', 'Remove files'],
}))

let progress: {
  study: Study
  updateStudy: UpdateStudy
  isHydrated: boolean
  markQuizPassed: (id: string) => void
}

function Lesson({ snapshot }: { snapshot: Study }) {
  const [study, updateStudy] = useState(snapshot)
  progress = {
    study, updateStudy, isHydrated: true,
    markQuizPassed: id => updateStudy(prev => ({
      ...prev,
      lessons: { ...prev.lessons, [id]: { completed: false, exercisesCompleted: [], quizPassed: true } },
    })),
  }
  return (
    <article>
      <QuizSection questions={quiz} lessonId={lessonId}>
        <InlineCheck id="ls" />
        <ExitCheck />
      </QuizSection>
    </article>
  )
}

const exit = () => within(screen.getByRole('region', { name: 'Exit check' }))
const inline = () => within(screen.getByRole('region', { name: 'Quick check' }))

it('keeps a miss and its correction without losing a previous answer across reloads', async () => {
  const user = userEvent.setup()
  const page = render(<Lesson snapshot={fresh} />)
  expect(exit().getByText('Question 1 of 2')).toBeVisible()
  await user.click(exit().getByLabelText('Change directory'))
  expect(progress.study.attempts).toEqual({})
  await user.click(exit().getByText('Check answer'))
  expect(exit().getByText('cd changes the working directory.')).toBeVisible()
  const section = screen.getByRole('region', { name: 'Exit check' })
  section.scrollIntoView = vi.fn()
  await user.click(exit().getByRole('button', { name: 'Next question' }))
  expect(exit().getByText('What does pwd do?')).toBeVisible()
  expect(exit().getByText('Check answer')).toBeDisabled()
  page.unmount()

  const resumed = render(<Lesson snapshot={progress.study} />)
  expect(exit().getByText('What does pwd do?')).toBeVisible()
  await user.click(exit().getByLabelText('Change directory'))
  await user.click(exit().getByText('Check answer'))
  expect(exit().getByText('pwd prints the current working directory.')).toBeVisible()
  expect(progress.study.lessons[lessonId]?.quizPassed).toBeFalsy()
  resumed.unmount()

  const retry = render(<Lesson snapshot={progress.study} />)
  await user.click(exit().getByText('Try again'))
  await user.click(exit().getByLabelText('Print directory'))
  await user.click(exit().getByText('Check answer'))
  expect(Object.values(progress.study.attempts).map(a => [a.questionId, a.correct])).toEqual([
    ['cd', true], ['pwd', false], ['pwd', true],
  ])
  expect(progress.study.cursor?.section).toBe('exit-check')
  retry.unmount()

  render(<Lesson snapshot={progress.study} />)
  expect(exit().getByText(/All 2 answers correct/)).toBeVisible()
  expect(exit().queryByRole('radio')).not.toBeInTheDocument()
})

it('does not reopen a corrected question when a stale device submits a later miss', () => {
  render(<Lesson snapshot={{ ...fresh, attempts: {
    correction: { lessonId, kind: 'exit', questionId: 'cd', correct: true, at: 1, choice: 1 },
    stale: { lessonId, kind: 'exit', questionId: 'cd', correct: false, at: 2, choice: 0 },
  } }} />)
  expect(exit().getByText('What does pwd do?')).toBeVisible()
})

it('keeps inline feedback separate from exit checks, practice and other lessons', async () => {
  const user = userEvent.setup()
  const page = render(<Lesson snapshot={{ ...fresh, attempts: {
    review: { lessonId, kind: 'review', questionId: 'cd', correct: true, at: 1, choice: 1 },
    elsewhere: { lessonId: 'other', kind: 'inline', questionId: 'ls', correct: true, at: 2, choice: 0 },
  } }} />)
  await user.click(inline().getByLabelText('Remove files'))
  await user.click(inline().getByText('Check answer'))
  page.unmount()
  render(<Lesson snapshot={progress.study} />)
  expect(inline().getByText(/Not quite/)).toBeVisible()
  expect(inline().getByText('ls lists directory contents.')).toBeVisible()
  expect(exit().getByText('What does cd do?')).toBeVisible()
  expect(progress.study.cursor?.section).toBe('check-ls')
})
