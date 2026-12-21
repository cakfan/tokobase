/**
 * Pre-commit review: whitespace, secret scan, typecheck, and build.
 * Run with `bun run review`. Dev-only script; not part of the Worker bundle.
 */

async function run(args: string[]) {
  const proc = Bun.spawn(args, { stdout: "pipe", stderr: "pipe" });
  const [stdout, stderr, code] = await Promise.all([
    new Response(proc.stdout).text(),
    new Response(proc.stderr).text(),
    proc.exited,
  ]);
  return { code, out: stdout.trim(), err: stderr.trim() };
}

async function changedFiles(): Promise<string[]> {
  const results = await Promise.all([
    run(["git", "diff", "--cached", "--name-only"]),
    run(["git", "diff", "--name-only"]),
    run(["git", "ls-files", "--others", "--exclude-standard"]),
  ]);
  const files = new Set<string>();
  for (const result of results) {
    for (const line of result.out.split("\n")) if (line.trim()) files.add(line.trim());
  }
  return [...files];
}

const failures: string[] = [];
const files = await changedFiles();
console.log(`Reviewing ${files.length} changed file(s).`);

const whitespace = await Promise.all([
  run(["git", "diff", "--check"]),
  run(["git", "diff", "--cached", "--check"]),
]);
for (const result of whitespace) {
  if (result.out) failures.push(`Whitespace errors:\n${result.out}`);
}

// Light secret scan. Placeholders and env references are allowed.
const secretPattern =
  /\b(BETTER_AUTH_SECRET|DOIT_API_KEY|DOIT_WEBHOOK_SECRET|API_KEY|ACCESS_TOKEN|PASSWORD|SECRET|TOKEN)\s*[:=]\s*["']?([A-Za-z0-9_/+=-]{12,})/i;
const skippedExtensions = new Set([".md", ".lock", ".svg", ".png", ".jpg", ".webp", ".woff", ".woff2", ".ico"]);
for (const file of files) {
  if (file.includes(".example") || file.includes(".dev.vars")) continue;
  const dot = file.lastIndexOf(".");
  if (dot >= 0 && skippedExtensions.has(file.slice(dot))) continue;

  const text = await Bun.file(file).text();
  text.split("\n").forEach((line, index) => {
    const match = secretPattern.exec(line);
    if (!match) return;
    const value = match[2] ?? "";
    if (/^(env\.|process\.env|import\.meta\.env|REPLACE_|ganti_|test_|contoh|<)/.test(value)) return;
    failures.push(`Possible secret at ${file}:${index + 1}`);
  });
}

for (const script of ["typecheck", "build", "test:race"]) {
  console.log(`\n$ bun run ${script}`);
  const result = await run(["bun", "run", script]);
  if (result.code !== 0) {
    failures.push(`${script} failed:\n${result.out}\n${result.err}`);
  } else {
    console.log("ok");
  }
}

console.log(`
Manual review checklist (confirm before committing):
  [ ] Diff read line by line; changes match the issue/plan
  [ ] New input validated with Zod at the API boundary
  [ ] Order/payment status changed only through the state machine
  [ ] Docs, ADR, roadmap, and AGENTS.md updated in the same change
  [ ] No credentials or personal data in the diff
`);

if (failures.length) {
  console.error("Review failed:");
  for (const failure of failures) console.error(`- ${failure}`);
  process.exit(1);
}
console.log("Review passed.");
