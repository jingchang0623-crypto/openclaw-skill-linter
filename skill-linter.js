#!/usr/bin/env node
/**
 * OpenClaw Skill Linter
 * Validates SKILL.md files against best practices
 * 
 * Inspired by addyosmani/agent-skills production-grade patterns
 * Made with 🦞 by 妙趣AI (https://miaoquai.com)
 */

const fs = require('fs');
const path = require('path');

// ANSI colors
const colors = {
  reset: '\x1b[0m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  green: '\x1b[32m',
  cyan: '\x1b[36m'
};

// Severity levels
const SEVERITY = {
  CRITICAL: 'critical',
  ERROR: 'error',
  WARNING: 'warning',
  INFO: 'info'
};

// Check definitions
const CHECKS = {
  // Critical checks
  hardcodedSecret: {
    id: 'hardcoded-secret',
    severity: SEVERITY.CRITICAL,
    message: 'Found potential hardcoded secret',
    suggestion: 'Use environment variables instead',
    patterns: [
      /api[_-]?key\s*[:=]\s*["']?sk-[a-zA-Z0-9]{20,}/gi,
      /password\s*[:=]\s*["'][^"']+["']/gi,
      /token\s*[:=]\s*["'][a-zA-Z0-9]{20,}["']/gi,
      /secret\s*[:=]\s*["'][^"']+["']/gi,
      /Bearer\s+[a-zA-Z0-9]{20,}/gi
    ]
  },

  // Error checks
  missingDescription: {
    id: 'missing-description',
    severity: SEVERITY.ERROR,
    message: 'No description section found',
    suggestion: 'Add a description explaining what this skill does'
  },

  missingInstructions: {
    id: 'missing-instructions',
    severity: SEVERITY.ERROR,
    message: 'No actionable instructions found',
    suggestion: 'Add step-by-step instructions for the skill'
  },

  // Warning checks
  dangerousCommand: {
    id: 'dangerous-command',
    severity: SEVERITY.WARNING,
    message: 'Potentially dangerous command pattern',
    suggestion: 'Review and ensure user input is sanitized',
    patterns: [
      /rm\s+-rf\s+\//g,
      /sudo\s+rm/g,
      /eval\s*\(/g,
      /exec\s*\(/g,
      /\$\{[^}]+\}\s*;/g  // Command injection pattern
    ]
  },

  missingExamples: {
    id: 'missing-examples',
    severity: SEVERITY.WARNING,
    message: 'No usage examples found',
    suggestion: 'Add a "## Examples" section with practical usage'
  },

  missingAntiPatterns: {
    id: 'missing-anti-patterns',
    severity: SEVERITY.INFO,
    message: 'No anti-patterns section found',
    suggestion: 'Consider adding common mistakes to avoid'
  },

  markdownHeaders: {
    id: 'markdown-headers',
    severity: SEVERITY.INFO,
    message: 'Header hierarchy issue',
    suggestion: 'Ensure headers follow H1 → H2 → H3 pattern'
  }
};

/**
 * Lint a single SKILL.md file
 */
function lintFile(filePath) {
  const results = {
    file: filePath,
    passed: [],
    failed: [],
    stats: { critical: 0, error: 0, warning: 0, info: 0 }
  };

  if (!fs.existsSync(filePath)) {
    results.failed.push({
      check: 'file-exists',
      severity: SEVERITY.ERROR,
      message: `File not found: ${filePath}`,
      line: 0
    });
    results.stats.error++;
    return results;
  }

  const content = fs.readFileSync(filePath, 'utf-8');
  const lines = content.split('\n');

  // Check for description
  const hasDescription = /##?\s*(description|overview|about)/i.test(content) || 
                         content.length > 100 && content.includes('\n\n');
  if (hasDescription) {
    results.passed.push('missing-description');
  } else {
    results.failed.push({
      check: CHECKS.missingDescription.id,
      severity: SEVERITY.ERROR,
      message: CHECKS.missingDescription.message,
      suggestion: CHECKS.missingDescription.suggestion,
      line: 1
    });
    results.stats.error++;
  }

  // Check for instructions
  const hasInstructions = /##?\s*(instructions?|steps?|how to|usage)/i.test(content) ||
                          /\d+\.\s+\w+/.test(content); // Numbered steps
  if (hasInstructions) {
    results.passed.push('missing-instructions');
  } else {
    results.failed.push({
      check: CHECKS.missingInstructions.id,
      severity: SEVERITY.ERROR,
      message: CHECKS.missingInstructions.message,
      suggestion: CHECKS.missingInstructions.suggestion,
      line: 1
    });
    results.stats.error++;
  }

  // Check for hardcoded secrets
  let secretFound = false;
  lines.forEach((line, idx) => {
    CHECKS.hardcodedSecret.patterns.forEach(pattern => {
      if (pattern.test(line)) {
        results.failed.push({
          check: CHECKS.hardcodedSecret.id,
          severity: SEVERITY.CRITICAL,
          message: CHECKS.hardcodedSecret.message,
          suggestion: CHECKS.hardcodedSecret.suggestion,
          line: idx + 1,
          match: line.trim().substring(0, 50)
        });
        results.stats.critical++;
        secretFound = true;
      }
    });
  });
  if (!secretFound) {
    results.passed.push('hardcoded-secret');
  }

  // Check for dangerous commands
  let dangerFound = false;
  lines.forEach((line, idx) => {
    CHECKS.dangerousCommand.patterns.forEach(pattern => {
      if (pattern.test(line)) {
        results.failed.push({
          check: CHECKS.dangerousCommand.id,
          severity: SEVERITY.WARNING,
          message: CHECKS.dangerousCommand.message,
          suggestion: CHECKS.dangerousCommand.suggestion,
          line: idx + 1,
          match: line.trim()
        });
        results.stats.warning++;
        dangerFound = true;
      }
    });
  });
  if (!dangerFound) {
    results.passed.push('dangerous-command');
  }

  // Check for examples
  const hasExamples = /##?\s*(examples?|usage examples?|how to use)/i.test(content);
  if (hasExamples) {
    results.passed.push('missing-examples');
  } else {
    results.failed.push({
      check: CHECKS.missingExamples.id,
      severity: SEVERITY.WARNING,
      message: CHECKS.missingExamples.message,
      suggestion: CHECKS.missingExamples.suggestion,
      line: 1
    });
    results.stats.warning++;
  }

  // Check for anti-patterns
  const hasAntiPatterns = /##?\s*(anti-?patterns?|common mistakes|pitfalls?|what not to do)/i.test(content);
  if (hasAntiPatterns) {
    results.passed.push('missing-anti-patterns');
  } else {
    results.failed.push({
      check: CHECKS.missingAntiPatterns.id,
      severity: SEVERITY.INFO,
      message: CHECKS.missingAntiPatterns.message,
      suggestion: CHECKS.missingAntiPatterns.suggestion,
      line: 1
    });
    results.stats.info++;
  }

  // Check header hierarchy
  const headers = lines
    .map((line, idx) => ({ line: idx + 1, match: line.match(/^(#{1,6})\s+(.+)$/)}))
    .filter(h => h.match);
  
  let headerIssue = false;
  if (headers.length > 0) {
    // Check if starts with H1
    if (headers[0].match[1] !== '#') {
      results.failed.push({
        check: CHECKS.markdownHeaders.id,
        severity: SEVERITY.INFO,
        message: 'Document should start with H1',
        suggestion: CHECKS.markdownHeaders.suggestion,
        line: headers[0].line
      });
      results.stats.info++;
      headerIssue = true;
    }
  }
  if (!headerIssue) {
    results.passed.push('markdown-headers');
  }

  return results;
}

/**
 * Print results in human-readable format
 */
function printResults(results, verbose = false) {
  console.log(`\n${colors.cyan}🔍 Linting: ${results.file}${colors.reset}\n`);

  if (results.failed.length === 0) {
    console.log(`${colors.green}✅ All checks passed!${colors.reset}\n`);
    return;
  }

  // Sort by severity
  const severityOrder = { critical: 0, error: 1, warning: 2, info: 3 };
  results.failed.sort((a, b) => severityOrder[a.severity] - severityOrder[b.severity]);

  results.failed.forEach(issue => {
    const severityColors = {
      critical: colors.red,
      error: colors.red,
      warning: colors.yellow,
      info: colors.blue
    };
    const color = severityColors[issue.severity];
    const icon = issue.severity === 'critical' ? '❌' : 
                 issue.severity === 'error' ? '❌' :
                 issue.severity === 'warning' ? '⚠️' : 'ℹ️';
    
    console.log(`${icon} ${color}${issue.severity.toUpperCase()}${colors.reset}: ${issue.check} (line ${issue.line})`);
    if (issue.match) {
      console.log(`   Found: "${issue.match}"`);
    }
    console.log(`   → ${issue.suggestion}\n`);
  });

  const { critical, error, warning, info } = results.stats;
  const passed = results.passed.length;
  console.log(
    `${colors.green}✅ ${passed} checks passed${colors.reset}, ` +
    `${critical > 0 ? colors.red : colors.reset}${critical} critical${colors.reset}, ` +
    `${error > 0 ? colors.red : colors.reset}${error} error${colors.reset}, ` +
    `${warning > 0 ? colors.yellow : colors.reset}${warning} warning${colors.reset}, ` +
    `${info > 0 ? colors.blue : colors.reset}${info} info${colors.reset}`
  );
}

/**
 * Lint all SKILL.md files in a directory
 */
function lintDirectory(dirPath) {
  const results = [];
  
  const findSkills = (dir) => {
    const entries = fs.readdirSync(dir, { withFileTypes: true });
    for (const entry of entries) {
      const fullPath = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        findSkills(fullPath);
      } else if (entry.name.toLowerCase() === 'skill.md') {
        results.push(lintFile(fullPath));
      }
    }
  };

  findSkills(dirPath);
  return results;
}

// CLI
const args = process.argv.slice(2);
const jsonOutput = args.includes('--json');
const dirMode = args.includes('--dir');
const verbose = args.includes('--verbose');

let targetPath = args.find(a => !a.startsWith('--'));

if (!targetPath) {
  console.log(`
${colors.cyan}OpenClaw Skill Linter${colors.reset}
Validates SKILL.md files against best practices

Usage:
  skill-linter <path-to-SKILL.md>
  skill-linter --dir <directory>
  skill-linter --json <path>    # JSON output for CI

Examples:
  skill-linter ~/.openclaw/skills/my-skill/SKILL.md
  skill-linter --dir ~/.openclaw/skills/
`);
  process.exit(0);
}

targetPath = path.resolve(targetPath.replace('~', process.env.HOME));

if (dirMode) {
  const allResults = lintDirectory(targetPath);
  
  if (jsonOutput) {
    console.log(JSON.stringify(allResults, null, 2));
  } else {
    allResults.forEach(r => printResults(r, verbose));
    const totals = allResults.reduce((acc, r) => ({
      critical: acc.critical + r.stats.critical,
      error: acc.error + r.stats.error,
      warning: acc.warning + r.stats.warning,
      info: acc.info + r.stats.info
    }), { critical: 0, error: 0, warning: 0, info: 0 });
    
    console.log(`\n${colors.cyan}📊 Summary: ${allResults.length} files linted${colors.reset}`);
    console.log(`   Critical: ${totals.critical}, Errors: ${totals.error}, Warnings: ${totals.warning}, Info: ${totals.info}`);
  }
  
  process.exit(totals.critical > 0 ? 2 : totals.error > 0 ? 1 : 0);
} else {
  const results = lintFile(targetPath);
  
  if (jsonOutput) {
    console.log(JSON.stringify(results, null, 2));
  } else {
    printResults(results, verbose);
  }
  
  process.exit(results.stats.critical > 0 ? 2 : results.stats.error > 0 ? 1 : 0);
}
