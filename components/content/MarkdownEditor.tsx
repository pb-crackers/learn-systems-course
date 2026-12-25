'use client'

import { useEffect, useRef, useState } from 'react'
import { EditorContent, useEditor } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import { Markdown } from '@tiptap/markdown'
import { Plugin } from '@tiptap/pm/state'
import { useProgress } from '@/hooks/useProgress'

const extensions = [
  StarterKit.configure({ link: { openOnClick: false }, underline: false, trailingNode: false }),
  Markdown.configure({ markedOptions: { breaks: true } }),
]

export default function MarkdownEditor({ noteId, label, personal }: { noteId: string; label: string; personal: boolean }) {
  const { study, updateStudy } = useProgress()
  const value = study.notes[noteId] ?? ''
  const current = useRef(value)
  const [tooLong, setTooLong] = useState(false)
  const editor = useEditor({
    immediatelyRender: false,
    extensions,
    content: value,
    contentType: 'markdown',
    editorProps: {
      attributes: { 'aria-label': label, 'aria-multiline': 'true', role: 'textbox', class: 'note-copy writing-area' },
    },
    onCreate({ editor }) {
      // The store limits serialized Markdown, not the number of visible characters.
      editor.registerPlugin(new Plugin({
        props: {
          handlePaste(_view, event) {
            const data = event.clipboardData
            const text = data?.getData('text/plain')
            if (!text || data?.types.includes('text/html') || editor.isActive('codeBlock')) return false
            if (!/^(?:#{1,6} |[-*+] |[0-9]+\. |```|> )/m.test(text)) return false
            return editor.commands.insertContent(text, { contentType: 'markdown' })
          },
        },
        filterTransaction(tr) {
          if (!tr.docChanged) return true
          const body = editor.markdown!.serialize(tr.doc.toJSON())
          const exceeds = body.length > 16000
          setTooLong(exceeds)
          if (exceeds) return false
          tr.setMeta('noteBody', body)
          return true
        },
      }))
      editor.view.dom.focus({ preventScroll: !personal })
    },
    onUpdate({ editor, transaction }) {
      const text = editor.isEmpty ? '' : transaction.getMeta('noteBody') ?? editor.getMarkdown()
      if (text === current.current) return
      current.current = text
      updateStudy(prev => {
        const notes = { ...prev.notes }
        if (text) notes[noteId] = text
        else delete notes[noteId]
        return { ...prev, notes }
      })
    },
  })

  useEffect(() => {
    if (!editor || current.current === value) return
    current.current = value
    editor.commands.setContent(value, { contentType: 'markdown', emitUpdate: false })
  }, [editor, value])

  return (
    <div className="min-w-0 text-base">
      <div className="mb-2 font-medium">{label}</div>
      <EditorContent editor={editor} />
      {tooLong ? <p role="alert" className="mt-2 text-sm text-destructive">That edit exceeds 16,000 Markdown characters. Try a shorter note.</p>
        : value.length >= 15500 && <p role="status" className="mt-2 text-sm">{16000 - value.length} characters left</p>}
    </div>
  )
}
