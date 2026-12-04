// Rejects a PR description that breaks the format or claims more than the evidence shows.
// Usage: node check-description.mjs "<title>" <body.md> <evidence.txt>
import { readFileSync } from "node:fs"

const [title, bodyPath, evidencePath] = process.argv.slice(2)
if (!evidencePath) {
  process.stderr.write('Usage: check-description.mjs "<title>" <body.md> <evidence.txt>\n')
  process.exit(2)
}
const body = readFileSync(bodyPath, "utf8").replace(/<!--[\s\S]*?-->/g, "")
const evidence = readFileSync(evidencePath, "utf8")
const errors = []

const ticket = evidence.match(/^TICKET: (.+)$/m)?.[1]
const criteria = Number(evidence.match(/^CRITERIA: (\d+)$/m)?.[1] ?? 0)
const tests = evidence.match(/^TESTS: (\d+)$/m)?.[1]
const results = [...evidence.matchAll(/^RESULT (.+?): (PASS|FAIL|NOT RUN)/gm)]

if (!/^[A-Z]+-\d+: \S/.test(title)) errors.push('Title must be "<TICKET-ID>: <what it does>".')
else if (ticket !== "NONE" && !title.startsWith(`${ticket}:`)) errors.push(`Title must start with ${ticket}.`)

if (/<TICKET-ID>|<what it does>|NWP-_+|\bTBD\b/.test(`${title}\n${body}`)) errors.push("A placeholder is left.")

const headings = ["What changed", "How I verified it", "Acceptance criteria", "Deliberately not done"]
const parts = body.split(/^## (.+)$/m)
const sections = new Map()
for (let i = 1; i < parts.length; i += 2) sections.set(parts[i].trim(), parts[i + 1].trim())
for (const heading of headings) {
  if (!sections.get(heading)) errors.push(`Section "${heading}" is missing or empty.`)
}
const found = [...sections.keys()].filter((heading) => headings.includes(heading))
if (found.join() !== headings.filter((heading) => sections.has(heading)).join()) errors.push("Sections are out of order.")

const changed = sections.get("What changed") ?? ""
if (/^\s*([-*|]|\d+\.) /m.test(changed)) errors.push('"What changed" must be prose, not a list.')
const paragraphs = changed.split(/\n\s*\n/).filter((p) => !p.startsWith("**Business impact:**"))
if (changed && paragraphs.length !== 1) errors.push('"What changed" needs exactly one paragraph.')
if (!/^\*\*Business impact:\*\* +\S/m.test(changed)) errors.push("The business impact line is missing.")

const verified = sections.get("How I verified it") ?? ""
if (verified && !verified.includes("npm test")) errors.push("Say what happened with `npm test`.")
for (const line of verified.split("\n")) {
  for (const [, command, result] of results) {
    if (line.includes(command) && result !== "PASS" && !/not run|fail/i.test(line)) {
      errors.push(`\`${command}\` is ${result} in the evidence, but the description does not say so.`)
    }
  }
  const claimed = line.match(/Tests:? +(\d+) passed/)?.[1]
  if (claimed && claimed !== tests) errors.push(`Claims ${claimed} tests passed; the evidence shows ${tests ?? "none"}.`)
}

const boxes = (sections.get("Acceptance criteria") ?? "").split("\n").filter((l) => /^- \[[ x]\]/.test(l))
if (boxes.length !== criteria) errors.push(`The ticket has ${criteria} criteria; the description lists ${boxes.length}.`)
for (const box of boxes) {
  if (box.startsWith("- [ ]") && !/Partial:|Not met:/.test(box)) errors.push(`Unticked without a reason: ${box}`)
}

const manual = verified.split("\n").filter((l) => /browser|curl|click|request/i.test(l))
for (const line of manual) process.stdout.write(`CONFIRM BY HAND: ${line.trim()}\n`)
for (const error of errors) process.stdout.write(`FAIL: ${error}\n`)
process.stdout.write(errors.length ? `${errors.length} problem(s).\n` : "PASS\n")
process.exit(errors.length ? 1 : 0)
