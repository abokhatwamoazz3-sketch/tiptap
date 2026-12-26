---
'@tiptap/extension-image': patch
---

Escape square brackets in image alt text when serializing to Markdown, so an image whose alt text contains `]` is not turned into plain text on the next parse.
