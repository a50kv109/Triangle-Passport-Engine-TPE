# Security Policy

## Supported Versions

| Version | Supported |
|---|---|
| v1.1.x | :white_check_mark: |
| < 1.1.0 | :x: |

## Runtime Security Posture

Triangle Passport Engine (TPE) executes purely client-side (Vite SPA) and deterministically in TypeScript/Node.js without external API keys, OAuth credentials, or backend secrets. SHA-256 passport digests (`tgpId`, `deterministicDigest`) provide deterministic content verification rather than asymmetric digital signatures.

## Reporting a Vulnerability

If you discover a security vulnerability, integrity-verification bypass, or mathematical soundness flaw within TPE, please report it via GitHub Issues (`https://github.com/a50kv109/Triangle-Passport-Engine-TPE/issues`) or contact the maintainers directly. Do not publicly disclose vulnerabilities until they have been addressed.
