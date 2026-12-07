'use client'

import { useEffect } from 'react'
import { EditorContent, useEditor } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import Placeholder from '@tiptap/extension-placeholder'
import { Bold, Italic, List, ListOrdered } from 'lucide-react'

export default function RichText({
  id,
  value,
  onChange,
  onBlur,
  disabled,
  placeholder,
  invalid,
}: {
  id: string
  value: string
  onChange: (html: string) => void
  onBlur?: () => void
  disabled?: boolean
  placeholder?: string
  invalid?: boolean
}) {
  const editor = useEditor({
    immediatelyRender: false,
    editable: !disabled,
    extensions: [
      StarterKit.configure({
        heading: false,
        codeBlock: false,
        code: false,
        blockquote: false,
        horizontalRule: false,
      }),
      Placeholder.configure({ placeholder: placeholder || '' }),
    ],
    content: value || '',
    editorProps: {
      attributes: {
        id,
        class: 'sitrep-prose min-h-[140px] px-3 py-2 text-sm text-[var(--ttdk-text-icon-primary)] focus:outline-none',
        'aria-label': 'Kronologi kejadian',
      },
    },
    onUpdate: ({ editor: e }) => onChange(e.isEmpty ? '' : e.getHTML()),
    onBlur: () => onBlur?.(),
  })

  useEffect(() => {
    editor?.setEditable(!disabled)
  }, [editor, disabled])

  useEffect(() => {
    if (editor && !editor.isFocused && (value || '') !== (editor.isEmpty ? '' : editor.getHTML())) {
      editor.commands.setContent(value || '', false)
    }
  }, [editor, value])

  const btn = (on: boolean, act: () => void, label: string, icon: React.ReactNode) => (
    <button
      type="button"
      aria-label={label}
      title={label}
      onMouseDown={(e) => e.preventDefault()}
      onClick={act}
      disabled={disabled}
      className={`rounded-[var(--ttdk-radius-xs)] p-1.5 transition ${
        on
          ? 'bg-[var(--ttdk-brand-subtle)] text-[var(--ttdk-brand-700)]'
          : 'text-[var(--ttdk-text-icon-secondary)] hover:bg-[var(--ttdk-bg-base-secondary)] hover:text-[var(--ttdk-text-icon-primary)]'
      }`}
    >
      {icon}
    </button>
  )

  return (
    <div
      className={`overflow-hidden rounded-[var(--ttdk-radius-sm)] border bg-[var(--ttdk-bg-card)] transition ${
        invalid
          ? 'border-[var(--ttdk-color-red-500,#ea4335)] ring-1 ring-[var(--ttdk-color-red-200,#fad2cf)]'
          : 'border-[var(--ttdk-stroke-subtle)] focus-within:border-[var(--ttdk-brand-strong)] focus-within:ring-2 focus-within:ring-[var(--ttdk-brand-100)]'
      } ${disabled ? 'bg-[var(--ttdk-bg-secondary-disabled)]' : ''}`}
    >
      {!disabled && (
        <div className="flex gap-0.5 border-b border-[var(--ttdk-stroke-subtle)] bg-[var(--ttdk-bg-base-secondary)] px-1.5 py-1">
          {btn(!!editor?.isActive('bold'), () => editor?.chain().focus().toggleBold().run(), 'Tebal', <Bold size={13} />)}
          {btn(!!editor?.isActive('italic'), () => editor?.chain().focus().toggleItalic().run(), 'Miring', <Italic size={13} />)}
          {btn(!!editor?.isActive('bulletList'), () => editor?.chain().focus().toggleBulletList().run(), 'Daftar', <List size={13} />)}
          {btn(!!editor?.isActive('orderedList'), () => editor?.chain().focus().toggleOrderedList().run(), 'Daftar bernomor', <ListOrdered size={13} />)}
        </div>
      )}
      <EditorContent editor={editor} />
    </div>
  )
}
