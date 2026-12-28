---
'@tiptap/markdown': patch
---

Bold, italic, links and other marks around an inline atom node, such as `**see [[a]] here**` with a custom chip node, are no longer dropped when Markdown is parsed, and the atom stays inside the same mark run when the document is serialized back to Markdown.
