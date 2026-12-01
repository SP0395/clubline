"use client";

import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { useEffect, useState } from "react";
import { buttonGhost, buttonPrimary } from "@/components/ui";

export function RichTextEditor({
  initialHtml,
  title,
  onCancel,
  onSave,
}: {
  initialHtml: string;
  title: string;
  onCancel: () => void;
  onSave: (html: string) => void;
}) {
  const [value, setValue] = useState(initialHtml);
  const editor = useEditor({
    extensions: [StarterKit.configure({ heading: { levels: [2, 3] }, link: false })],
    content: initialHtml,
    immediatelyRender: false,
    editorProps: {
      attributes: {
        class: "tiptap rich-text rounded-md border border-edge bg-ink px-3 py-2.5 text-[13px] leading-relaxed text-chalk",
        "data-placeholder": "Write something…",
      },
    },
    onUpdate: ({ editor: instance }) => setValue(instance.getHTML()),
  });

  useEffect(() => {
    return () => {
      editor?.destroy();
    };
  }, [editor]);

  if (!editor) return null;

  const btn = "rounded border border-edge px-2 py-1 text-[11px] text-moss transition hover:text-chalk";

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-ink/80 p-4" role="dialog" aria-modal="true" aria-label={title}>
      <div className="w-full max-w-[720px] rounded-xl border border-edge bg-ink-2 p-4 shadow-2xl">
        <div className="flex items-center justify-between">
          <h2 className="text-[13px] font-semibold text-chalk">{title}</h2>
          <button type="button" onClick={onCancel} className="text-[11px] text-moss hover:text-chalk">
            Cancel
          </button>
        </div>
        <div className="mt-3 flex flex-wrap gap-1.5">
          <button type="button" className={btn} onClick={() => editor.chain().focus().toggleBold().run()} aria-pressed={editor.isActive("bold")}>
            <strong>B</strong>
          </button>
          <button type="button" className={btn} onClick={() => editor.chain().focus().toggleItalic().run()} aria-pressed={editor.isActive("italic")}>
            <em>I</em>
          </button>
          <button type="button" className={btn} onClick={() => editor.chain().focus().toggleBulletList().run()} aria-pressed={editor.isActive("bulletList")}>
            • List
          </button>
          <button type="button" className={btn} onClick={() => editor.chain().focus().toggleOrderedList().run()} aria-pressed={editor.isActive("orderedList")}>
            1. List
          </button>
          <button type="button" className={btn} onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()} aria-pressed={editor.isActive("heading", { level: 2 })}>
            H2
          </button>
          <button type="button" className={btn} onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()} aria-pressed={editor.isActive("heading", { level: 3 })}>
            H3
          </button>
          <button type="button" className={btn} onClick={() => editor.chain().focus().toggleBlockquote().run()} aria-pressed={editor.isActive("blockquote")}>
            Quote
          </button>
          <button type="button" className={btn} onClick={() => editor.chain().focus().unsetAllMarks().clearNodes().run()}>
            Clear
          </button>
        </div>
        <div className="mt-2 max-h-[50vh] overflow-y-auto">
          <EditorContent editor={editor} />
        </div>
        <div className="mt-4 flex justify-end gap-2">
          <button type="button" className={buttonGhost} onClick={onCancel}>
            Cancel
          </button>
          <button type="button" className={buttonPrimary} onClick={() => onSave(value)}>
            Save text
          </button>
        </div>
      </div>
    </div>
  );
}
