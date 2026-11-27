# Contributing to Huntly

Thank you for your interest in contributing to Huntly! We welcome contributions from developers of all experience levels.

## 🏁 Getting Started

1. **Fork** this repository
2. **Clone** your fork locally
3. **Install dependencies**: `npm install`
4. **Set up your environment**: Copy `.env.example` to `.env` and configure your database + Gemini API key
5. **Push the schema**: `npx prisma db push`
6. **Seed data**: `npm run prisma:seed`
7. **Start dev server**: `npm run dev`

## 📋 How to Contribute

### Reporting Bugs

- Use the [GitHub Issues](../../issues) tab
- Include your Node.js version, OS, and browser
- Provide steps to reproduce the issue
- Include error messages and screenshots if applicable

### Suggesting Features

- Open a [GitHub Issue](../../issues) with the `enhancement` label
- Describe the problem your feature would solve
- Propose your solution and any alternatives you've considered

### Submitting Code

1. Create a feature branch from `main`: `git checkout -b feat/your-feature`
2. Make your changes
3. Run type checking: `npx tsc --noEmit`
4. Run the build: `npm run build`
5. Commit with a clear message: `git commit -m "feat: add Workday ATS integration"`
6. Push to your fork: `git push origin feat/your-feature`
7. Open a Pull Request against `main`

## 🎯 Good First Issues

Looking for where to start? Here are some areas that would benefit from contributions:

- **New ATS Integrations**: Add support for Workday, iCIMS, SmartRecruiters, or BambooHR in `src/lib/platforms.ts`
- **AI Prompt Improvements**: Enhance scoring accuracy in `src/lib/gemini.ts` for specific industries
- **Notification Channels**: Add Discord, Slack, or WhatsApp support alongside Telegram
- **Accessibility**: Improve keyboard navigation, screen reader support, and ARIA labels
- **Localization**: Add i18n support for non-English job markets
- **Testing**: Write unit and integration tests for API routes and components
- **Documentation**: Improve inline code comments, add JSDoc types, or write tutorials

## 🧩 Code Style

- **TypeScript** is required for all source files
- Use **functional components** with hooks (no class components)
- Follow the existing **Tailwind CSS** patterns for styling
- Use **Zod** for runtime validation on API routes
- Keep components in `src/components/` and utilities in `src/lib/`

## 📐 Commit Convention

We use [Conventional Commits](https://www.conventionalcommits.org/):

- `feat:` — New feature
- `fix:` — Bug fix
- `docs:` — Documentation changes
- `style:` — Code formatting (no logic changes)
- `refactor:` — Code restructuring
- `test:` — Adding or updating tests
- `chore:` — Build process or tooling changes

## 🔒 Security

If you discover a security vulnerability, please **do not** open a public issue. Instead, email the maintainer directly. See [SECURITY.md](SECURITY.md) for details.

## 📄 License

By contributing, you agree that your contributions will be licensed under the [MIT License](LICENSE).

---

Thank you for helping make job hunting less painful for everyone! 💚
