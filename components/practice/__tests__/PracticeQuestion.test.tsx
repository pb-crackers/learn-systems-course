import { afterEach, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { Question } from '@/types/study'
import { PracticeQuestion } from '../PracticeQuestion'

const question: Question = {
  id: 'hw-q1', lessonId: 'cpu', title: 'The CPU',
  question: 'What are the three steps of the fetch-decode-execute cycle in the correct order?',
  options: ['Decode first', 'Execute first', 'Fetch, Decode, Execute', 'Fetch, Execute, Decode'],
  correctIndex: 2, explanation: 'The CPU fetches the instruction before decoding it.',
}

afterEach(() => {
  vi.unstubAllGlobals()
})

it('keeps an ungraded draft and requires an explicit self-assessment after revealing the reference', async () => {
  const user = userEvent.setup()
  const save = vi.fn()
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('offline')))
  render(<PracticeQuestion question={question} preferExplain last onAnswer={save} onNext={vi.fn()} />)
  expect(screen.queryByText(/fetch/i)).not.toBeInTheDocument()
  await user.type(screen.getByRole('textbox'), 'Decode first')
  await user.click(screen.getByRole('button', { name: 'Check answer' }))
  expect(await screen.findByRole('alert')).toHaveTextContent('unavailable')
  expect(screen.getByRole('textbox')).toHaveValue('Decode first')
  await user.click(screen.getByRole('button', { name: 'Review it myself' }))
  expect(screen.getByText(question.explanation)).toBeVisible()
  expect(save).not.toHaveBeenCalled()
  await user.click(screen.getByRole('button', { name: 'I missed it' }))
  expect(save).toHaveBeenCalledWith({ choice: -1, kind: 'explain', response: 'Decode first', correct: false })
})

it('keeps the original grade when a follow-up discusses a correction', async () => {
  const user = userEvent.setup()
  const save = vi.fn()
  const fetch = vi.fn()
    .mockResolvedValueOnce(Response.json({ correct: false, feedback: 'What happens before decoding?' }))
    .mockResolvedValueOnce(Response.json({ correct: true, feedback: 'Right, it fetches first.' }))
  vi.stubGlobal('fetch', fetch)
  render(<PracticeQuestion question={question} preferExplain last onAnswer={save} onNext={vi.fn()} />)
  await user.type(screen.getByRole('textbox'), 'Decode first')
  await user.click(screen.getByRole('button', { name: 'Check answer' }))
  await user.type(await screen.findByLabelText('Ask a follow-up'), 'Does it fetch first?')
  await user.click(screen.getByRole('button', { name: 'Send follow-up' }))
  expect(await screen.findByText('Right, it fetches first.')).toBeVisible()
  expect(save).toHaveBeenCalledTimes(1)
  expect(save).toHaveBeenCalledWith(expect.objectContaining({ correct: false, feedback: 'What happens before decoding?' }))
  expect(screen.getByRole('status')).toHaveTextContent('Not quite')
})
