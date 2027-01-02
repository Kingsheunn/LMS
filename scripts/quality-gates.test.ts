import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import ts from "typescript";
import { describe, expect, it } from "vitest";

function comments(source: string, filename = "source.ts") {
  const file = ts.createSourceFile(filename, source, ts.ScriptTarget.Latest, true);
  const ranges = new Map<number, ts.CommentRange>();
  function visit(node: ts.Node) {
    for (const range of [...(ts.getLeadingCommentRanges(source, node.pos) || []), ...(ts.getTrailingCommentRanges(source, node.end) || [])]) {
      ranges.set(range.pos, range);
    }
    ts.forEachChild(node, visit);
  }
  visit(file);
  return [...ranges.values()].map(range => ({
    text: source.slice(range.pos, range.end).trim(),
    line: file.getLineAndCharacterOfPosition(range.pos).line + 1,
  }));
}

function invalidMarkers(before: string, after: string, filename?: string) {
  const previous = new Set(comments(before, filename).map(comment => comment.text));
  return comments(after, filename).filter(comment => {
    const text = comment.text.replace(/^\/[/*]\s?|\*\/$/g, "").trim();
    return /\bponytail:/.test(text) && !previous.has(comment.text) &&
      !/ponytail:\s*ceiling=[^;\s][^;\n]*;\s*revisit=[^;\s][^;\n]*;\s*upgrade=\S/.test(text);
  }).map(comment => comment.line);
}

describe("incremental source-comment policy", () => {
  it("accepts a complete new deferral", () => {
    expect(invalidMarkers("", "// ponytail: ceiling=100 rows; revisit=larger history; upgrade=paginate\nconst rows = [];" )).toEqual([]);
  });
  it("rejects missing metadata and modified legacy deferrals", () => {
    expect(invalidMarkers("", "// ponytail: temporary\nconst rows = [];" )).toEqual([1]);
    expect(invalidMarkers("", "/* ponytail: ceiling= ; revisit=later; upgrade= */")).toEqual([1]);
    expect(invalidMarkers("// ponytail: old", "// ponytail: changed")).toEqual([1]);
  });
  it("leaves unchanged legacy comments alone", () => {
    expect(invalidMarkers("// ponytail: legacy\nconst value = 1;", "// ponytail: legacy\nconst value = 2;")).toEqual([]);
  });
  it("ignores prose and string examples", () => {
    expect(invalidMarkers("", 'const example = "ponytail: temporary";')).toEqual([]);
    expect(invalidMarkers("", 'const example = /ponytail:/;')).toEqual([]);
  });
  it("checks new or changed repository source comments", () => {
    const git = (...args: string[]) => execFileSync("git", args, { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();
    const requestedBase = process.env.QUALITY_BASE_REF;
    const base = requestedBase && !/^0+$/.test(requestedBase) ? requestedBase : "origin/main";
    const files = new Set([...git("diff", "--name-only", base).split("\n"), ...git("ls-files", "--others", "--exclude-standard").split("\n")]);
    const failures: string[] = [];
    for (const filename of files) {
      if (!/\.(?:[cm]?js|jsx|tsx?)$/.test(filename) || !existsSync(filename) || filename === "next-env.d.ts") continue;
      let before = "";
      try { before = git("show", `${base}:${filename}`); } catch { /* New files have no baseline. */ }
      for (const line of invalidMarkers(before, readFileSync(filename, "utf8"), filename)) failures.push(`${filename}:${line}`);
    }
    expect(failures, "Deferrals need ceiling, revisit, and upgrade metadata").toEqual([]);
  }, 15_000);
});
