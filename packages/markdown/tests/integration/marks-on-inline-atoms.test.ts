import { Editor, Node } from '@tiptap/core'
import { Bold } from '@tiptap/extension-bold'
import { Code } from '@tiptap/extension-code'
import { Document } from '@tiptap/extension-document'
import { HardBreak } from '@tiptap/extension-hard-break'
import { Italic } from '@tiptap/extension-italic'
import { Link } from '@tiptap/extension-link'
import { Paragraph } from '@tiptap/extension-paragraph'
import { Text } from '@tiptap/extension-text'
import { Markdown } from '@tiptap/markdown'
import { describe, expect, it } from 'vite-plus/test'

import { MarkdownManager } from '../../src/MarkdownManager.js'

const Chip = Node.create({
  name: 'chip',
  inline: true,
  group: 'inline',
  atom: true,
  addAttributes: () => ({ label: { default: '' } }),
  parseHTML: () => [{ tag: 'span[data-chip]' }],
  renderHTML: ({ HTMLAttributes }) => ['span', { 'data-chip': '', ...HTMLAttributes }],
  markdownTokenName: 'chip',
  markdownTokenizer: {
    name: 'chip',
    level: 'inline',
    start: (src: string) => src.indexOf('[['),
    tokenize(src: string) {
      const match = /^\[\[([^\]]+)\]\]/.exec(src)
      return match ? { type: 'chip', raw: match[0], label: match[1] } : undefined
    },
  },
  parseMarkdown: (token: any) => ({ type: 'chip', attrs: { label: token.label ?? '' } }),
  renderMarkdown: (node: any) => `[[${node.attrs?.label ?? ''}]]`,
})

const extensions = [Document, Paragraph, Text, Bold, Italic, Code, Link, HardBreak, Chip]

const createManager = () => new MarkdownManager({ extensions })

const paragraph = (content: any[]) => ({ type: 'doc', content: [{ type: 'paragraph', content }] })

describe('marks on inline atom nodes', () => {
  it.each([
    '**[[a]]**',
    '**bold [[a]] more**',
    '*x [[a]]* y',
    '***[[a]]***',
    '**a [[b]]** c',
    'a **[[b]] c**',
  ])('keeps %s through a parse and serialize round trip', source => {
    const manager = createManager()

    expect(manager.serialize(manager.parse(source))).toBe(source)
  })

  it('puts the surrounding mark on the parsed atom', () => {
    const manager = createManager()

    const content = manager.parse('**bold [[a]] more**').content?.[0]?.content

    expect(content).toEqual([
      { type: 'text', text: 'bold ', marks: [{ type: 'bold' }] },
      { type: 'chip', attrs: { label: 'a' }, marks: [{ type: 'bold' }] },
      { type: 'text', text: ' more', marks: [{ type: 'bold' }] },
    ])
  })

  it('keeps one mark run when serializing an atom that carries the mark', () => {
    const manager = createManager()

    const markdown = manager.serialize(
      paragraph([
        { type: 'text', text: 'bold ', marks: [{ type: 'bold' }] },
        { type: 'chip', attrs: { label: 'a' }, marks: [{ type: 'bold' }] },
        { type: 'text', text: ' more', marks: [{ type: 'bold' }] },
      ]),
    )

    expect(markdown).toBe('**bold [[a]] more**')
  })

  it('keeps a link with attributes open across an atom', () => {
    const manager = createManager()
    const link = { type: 'link', attrs: { href: 'https://example.com' } }

    const markdown = manager.serialize(
      paragraph([
        { type: 'text', text: 'see ', marks: [link] },
        { type: 'chip', attrs: { label: 'a' }, marks: [link] },
      ]),
    )

    expect(markdown).toBe('[see [[a]]](https://example.com)')
  })

  it('leaves an unmarked atom between marked text outside the marks', () => {
    const manager = createManager()

    expect(manager.serialize(manager.parse('**a** [[b]] **c**'))).toBe('**a** [[b]] **c**')
  })

  it('still ends marks at a hard break', () => {
    const manager = createManager()

    expect(manager.serialize(manager.parse('**a  \nb**'))).toBe('**a**  \n**b**')
  })

  it('loads marked atoms into an editor and gives the same Markdown back', () => {
    const editor = new Editor({
      extensions: [...extensions, Markdown],
      content: '**bold [[a]] more**',
      contentType: 'markdown',
    })

    expect(() => editor.state.doc.check()).not.toThrow()
    expect(editor.state.doc.firstChild?.child(1).marks.map(mark => mark.type.name)).toEqual([
      'bold',
    ])
    expect(editor.getMarkdown()).toBe('**bold [[a]] more**')

    editor.destroy()
  })
})
