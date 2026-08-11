# Image drag-and-drop corrections

This group covers local-file and browser-image drop payloads.

Corrected:

- Encodes spaces, parentheses, fragments, and other special characters in local image destinations.
- Recognizes image files by extension when the operating system omits the MIME type.
- Accepts browser image drags that also contain a plain-text flavor.
- Keeps non-image drops outside the image insertion path.

Regression coverage: `image-drop-failures.spec.ts`.
