#!/usr/bin/env bash

set -euo pipefail

repository_root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$repository_root"

if ! node -e 'process.exit(parseInt(process.versions.node, 10) >= 26 ? 0 : 1)'; then
  echo "Node.js 26 or later is required." >&2
  exit 1
fi
npm_version="$(npm --version)"
if [[ "${npm_version%%.*}" != "12" ||
  "$(printf '%s\n' 12.2.2 "${npm_version}" | sort -V | head -n 1)" != "12.2.2" ]]; then
  echo "npm 12.2.2 or a later npm 12 is required." >&2
  exit 1
fi

required_files=(
  "AGENTS.md"
  "README.md"
  "LICENSE.md"
  ".editorconfig"
  ".gitattributes"
  ".gitignore"
  ".npmrc"
  "eslint.config.mjs"
  "package.json"
  "package-lock.json"
  "react-doctor.config.json"
  ".github/dependabot.yml"
  "tsconfig.json"
  "tsconfig.build.json"
  "src/index.tsx"
  "src/OntologyExplorerContract.ts"
  "dist/index.js"
  "dist/index.d.ts"
  "styles/tokens.css"
  "scripts/core-browser.mjs"
  "scripts/calendar-browser.mjs"
  "scripts/community-browser.mjs"
  "styles/index.css"
  "styles/fonts.css"
  "scripts/ontology-explorer-browser.mjs"
  "scripts/form-controls-browser.mjs"
  "scripts/graph-edge-browser.mjs"
  "scripts/graph-native-overlay-browser.mjs"
  "scripts/relationship-column-header-browser.mjs"
  "scripts/dialog-playground-browser.mjs"
  "scripts/ordered-choice-list-browser.mjs"
  "scripts/modal-form-controls-browser.mjs"
  "scripts/panel-content-browser.mjs"
  "scripts/build-consumer.mjs"
  "scripts/run-parallel.mjs"
  "scripts/audit-gate.mjs"
  "audit-exceptions.json"
  "scripts/check-react-doctor-report.mjs"
  "scripts/dependency-age-gate.sh"
  "scripts/react-doctor-gate.sh"
  "scripts/tests/fixtures/react-doctor-invalid.json"
  ".claude/skills/design-system/SKILL.md"
  ".claude/skills/repository-tooling/SKILL.md"
  ".claude/skills/selfreview/SKILL.md"
)

for required_file in "${required_files[@]}"; do
  test -f "$required_file" || { echo "Missing required file: $required_file" >&2; exit 1; }
done

for required_executable in scripts/*.sh; do
  if [[ ! -x "${required_executable}" ]]; then
    echo "Required executable is not executable: ${required_executable}" >&2
    exit 1
  fi
  bash -n "${required_executable}"
done

grep -Fqx "Copyright 2026 tubededentifrice" LICENSE.md
grep -Fq '"license": "FSL-1.1-ALv2"' package.json
grep -Fq 'FSL-1.1-ALv2' README.md
grep -Fq 'export const OPENDLE_UI_VERSION' src/index.tsx
node --check scripts/build-consumer.mjs
node --check scripts/run-parallel.mjs
node --check scripts/audit-gate.mjs
if node scripts/run-parallel.mjs --jobs 0 true >/dev/null 2>&1; then
  echo "The parallel runner accepted an unsafe job count." >&2
  exit 1
fi
if node scripts/run-parallel.mjs true false >/dev/null 2>&1; then
  echo "The parallel runner passed with a failed command." >&2
  exit 1
fi
node --check scripts/check-react-doctor-report.mjs
node --check scripts/ontology-explorer-browser.mjs
node --check scripts/form-controls-browser.mjs
node --check scripts/graph-edge-browser.mjs
node --check scripts/graph-native-overlay-browser.mjs
node --check scripts/relationship-column-header-browser.mjs
node --check scripts/dialog-playground-browser.mjs
node --check scripts/ordered-choice-list-browser.mjs
node --check scripts/modal-form-controls-browser.mjs
node --check scripts/panel-content-browser.mjs
node --check scripts/action-button-browser.mjs
node --check scripts/core-browser.mjs
node --check scripts/calendar-browser.mjs
node --check scripts/community-browser.mjs
node --check scripts/tag-input-browser.mjs
node --check scripts/on-error-browser.mjs
node --check scripts/channel-grid-browser.mjs
node --check scripts/toast-browser.mjs
node --check scripts/member-list-browser.mjs
node --input-type=module -e "import('./dist/index.js').then((shared) => { for (const name of ['AccountMenu', 'AdvancedFieldsDisclosure', 'BoundedDataExplorer', 'ChangeTimeline', 'DateTime', 'Dialog', 'ExplorerWorkspace', 'FileDropZone', 'FormActions', 'FormField', 'FormSection', 'InlineAlert', 'ManagedFileList', 'MetadataBagList', 'OntologyInheritanceTree', 'OperationPlayground', 'PanelContent', 'CalendarBoard', 'PasskeyList', 'PostDetailDialog', 'ReviewPlanCard', 'SavedViewCanvas', 'TagFilterBar', 'SearchableSelect', 'SecretRevealPanel', 'WorkspaceSelector']) if (!(name in shared)) throw new Error('Missing shared export: ' + name); })"

grep -qx "min-release-age=14" .npmrc
grep -q 'OPENDLE_UI_DEPENDENCY_MIN_AGE_DAYS:-14' scripts/dependency-age-gate.sh
jq -e . react-doctor.config.json >/dev/null
test "$(grep -Fxc "      default-days: 14" .github/dependabot.yml)" -eq 2

./scripts/dependency-age-gate.sh check
if OPENDLE_UI_DEPENDENCY_MIN_AGE_DAYS=13 ./scripts/dependency-age-gate.sh check >/dev/null 2>&1; then
  echo "The dependency age expected-failure check passed unexpectedly." >&2
  exit 1
fi
if ./scripts/dependency-age-gate.sh unsafe-action >/dev/null 2>&1; then
  echo "The dependency age unsafe-input check passed unexpectedly." >&2
  exit 1
fi
if node scripts/check-react-doctor-report.mjs scripts/tests/fixtures/react-doctor-invalid.json >/dev/null 2>&1; then
  echo "The React Doctor expected-failure fixture passed unexpectedly." >&2
  exit 1
fi
if node scripts/check-react-doctor-report.mjs >/dev/null 2>&1; then
  echo "The React Doctor missing-input check passed unexpectedly." >&2
  exit 1
fi
if node scripts/check-react-doctor-report.mjs scripts/tests/fixtures/react-doctor-skipped.json >/dev/null 2>&1; then
  echo "The React Doctor skipped-check fixture passed unexpectedly." >&2
  exit 1
fi
if node scripts/check-react-doctor-runtime.mjs unsafe-action >/dev/null 2>&1; then
  echo "The React Doctor runtime unsafe-input check passed unexpectedly." >&2
  exit 1
fi

# Build the package one time. Then run the checks at the same time, the
# slowest first, so that the slowest check sets the total time.
npm run build
slowest_first=(
  "node --test"
  "node scripts/graph-edge-browser.mjs"
  "node scripts/community-browser.mjs"
  "npm run lint -- --cache --cache-strategy content --cache-location node_modules/.cache/eslint/"
  "node scripts/calendar-browser.mjs"
  "node scripts/data-table-browser.mjs"
  "node scripts/form-controls-browser.mjs"
  "node scripts/graph-viewport-content-browser.mjs"
  "node scripts/relationship-column-header-browser.mjs"
  "node scripts/relationship-graph-browser.mjs"
)
checks=("${slowest_first[@]}")
# The node tests run the GraphInspector browser scripts.
for script in scripts/*-browser.mjs; do
  [[ "${script}" == scripts/graph-inspector-* ]] && continue
  [[ " ${slowest_first[*]} " == *" ${script}"* ]] && continue
  checks+=("node ${script}")
done
checks+=(
  "npm run format:check"
  "npm run typecheck"
  "npm run security"
  "./scripts/react-doctor-gate.sh"
)
node scripts/run-parallel.mjs "${checks[@]}"

git diff --check
git diff --cached --check

# Report fallow findings and copied code in the changed files. This report does not fail the check.
if command -v fallow >/dev/null; then
  FALLOW_UPDATE_CHECK=off fallow review --brief || true
else
  echo "fallow is not installed: no fallow report."
fi
if command -v jscpd >/dev/null; then
  jscpd --changed --baseline "$(git rev-parse --git-dir)/jscpd-baseline.json" \
    --reporters ai --no-colors src styles || true
else
  echo "jscpd is not installed: no duplicate report."
fi

echo "Repository checks passed."
