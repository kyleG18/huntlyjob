# Security Policy

## Supported Versions

| Version | Supported |
|:--------|:----------|
| 1.x     | ✅ Yes    |

## Reporting a Vulnerability

If you discover a security vulnerability in Huntly, please report it responsibly:

1. **Do NOT** open a public GitHub issue
2. Email the maintainer with:
   - Description of the vulnerability
   - Steps to reproduce
   - Potential impact
   - Suggested fix (if any)

We will acknowledge your report within 48 hours and work on a fix as quickly as possible.

## Security Measures

Huntly implements the following security practices:

- **Password hashing**: bcrypt with cost factor 12
- **Token hashing**: SHA-256 for email verification and password reset tokens
- **Rate limiting**: IP-based rate limiting on authentication endpoints
- **Input validation**: Zod schema validation on all API routes
- **CSRF protection**: Built-in NextAuth CSRF tokens
- **Timing-safe comparisons**: Constant-time password rejection for non-existent accounts
- **Token expiry**: 24h email verification tokens, 30min password reset tokens
- **Single-use tokens**: All verification and reset tokens are invalidated after use

## Dependencies

We monitor dependencies for known vulnerabilities and update regularly. Run `npm audit` to check for known issues.
