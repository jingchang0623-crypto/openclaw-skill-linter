# OpenClaw Skill Linter 🔍

A lightweight linter for validating OpenClaw Skills files against best practices.

## Why This Matters

OpenClaw Skills are powerful, but writing them correctly matters. This linter catches:
- Missing required sections
- Security issues (hardcoded secrets, dangerous patterns)
- Markdown formatting problems
- Best practice violations

Inspired by [addyosmani/agent-skills](https://github.com/addyosmani/agent-skills) production-grade patterns.

## Installation

```bash
# Clone and use directly
git clone https://github.com/jingchang0623-crypto/openclaw-skill-linter.git
cd openclaw-skill-linter

# Or install globally
npm install -g openclaw-skill-linter
```

## Usage

```bash
# Lint a single SKILL.md
node skill-linter.js path/to/SKILL.md

# Lint all skills in a directory
node skill-linter.js --dir ~/.openclaw/skills/

# Output as JSON for CI integration
node skill-linter.js --json path/to/SKILL.md
```

## What It Checks

| Check | Severity | Description |
|-------|----------|-------------|
| `missing-description` | Error | SKILL.md must have a description |
| `missing-instructions` | Error | SKILL.md must have actionable instructions |
| `hardcoded-secret` | Critical | No API keys, passwords, or tokens in plaintext |
| `dangerous-command` | Warning | Flags rm -rf, sudo, eval with user input |
| `missing-examples` | Warning | Skills should include usage examples |
| `missing-anti-patterns` | Info | Consider adding anti-patterns section |
| `markdown-headers` | Info | Check header hierarchy |

## Example Output

```
🔍 Linting: ~/.openclaw/skills/my-skill/SKILL.md

❌ CRITICAL: hardcoded-secret (line 23)
   Found potential API key pattern: "api_key: sk-xxxxx"
   → Use environment variables instead

⚠️  WARNING: missing-examples
   No usage examples found
   → Add a "## Examples" section

✅ 6 checks passed, 1 critical, 1 warning, 0 info
```

## CI Integration

```yaml
# GitHub Actions example
name: Lint Skills
on: [push, pull_request]

jobs:
  lint:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
      - run: npm install -g openclaw-skill-linter
      - run: skill-linter --dir ./skills/ --fail-on critical
```

## Related Projects

- [OpenClaw](https://github.com/openclaw/openclaw) - The AI assistant framework
- [addyosmani/agent-skills](https://github.com/addyosmani/agent-skills) - Production-grade agent skills
- [miaoquai.com](https://miaoquai.com) - AI tools & tutorials

## License

MIT

---

Made with 🦞 by [妙趣AI](https://miaoquai.com)
