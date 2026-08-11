# Muya privacy correction

This group covers automatic page-title requests for pasted URLs.

Corrected:

- Blocks loopback and localhost title requests.
- Blocks RFC1918 IPv4, link-local, and private/local IPv6 destinations.
- Restricts title fetching to valid HTTP and HTTPS URLs.
- Preserves title fetching for eligible public web URLs.

Regression coverage: `page-title-private-network-failures.spec.ts`.
