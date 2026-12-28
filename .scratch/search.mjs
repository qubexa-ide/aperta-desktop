// Scratch helper: recursive content search (rg is unavailable in this environment).
// Usage: node .scratch/search.mjs <regex> [path ...] [--max=80] [--files-only] [--ext=ts,tsx,json]
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const args = process.argv.slice(2);
const flags = args.filter((a) => a.startsWith("--"));
const rest = args.filter((a) => !a.startsWith("--"));
const pattern = new RegExp(rest[0], "u");
const roots = rest.slice(1).length ? rest.slice(1) : ["."];
const max = Number(flags.find((f) => f.startsWith("--max="))?.slice(6) ?? 120);
const filesOnly = flags.includes("--files-only");
const extArg = flags.find((f) => f.startsWith("--ext="));
const exts = extArg ? extArg.slice(6).split(",") : null;
const skip = new Set([
	"node_modules",
	".git",
	"Pods",
	".expo",
	".artifacts",
	".vite",
	".vite-temp",
	".kotlin",
	"composeResources/build",
	".swiftpm",
	"graphify-out",
	"dist",
	"build",
	".next",
	".turbo",
	"out",
	"target",
	"graphify-out",
	"DerivedData",
	".gradle",
	".build",
	".idea",
	".vscode",
	"coverage",
	"tsconfig.tsbuildinfo",
]);

function walk(dir, acc) {
	let entries;
	try {
		entries = readdirSync(dir, { withFileTypes: true });
	} catch {
		return acc;
	}
	for (const entry of entries) {
		if (skip.has(entry.name)) continue;
		const p = join(dir, entry.name);
		if (entry.isDirectory()) walk(p, acc);
		else {
			if (exts && !exts.some((e) => entry.name.endsWith(`.${e}`))) continue;
			acc.push(p);
		}
	}
	return acc;
}

const files = [];
for (const root of roots) {
	let st;
	try {
		st = statSync(root);
	} catch {
		continue;
	}
	if (st.isDirectory()) walk(root, files);
	else files.push(root);
}

let count = 0;
for (const file of files) {
	let text;
	try {
		text = readFileSync(file, "utf8");
	} catch {
		continue;
	}
	if (filesOnly) {
		if (pattern.test(text)) {
			console.log(relative(".", file));
			count++;
		}
	} else {
		const lines = text.split(/\r?\n/);
		for (let i = 0; i < lines.length; i++) {
			pattern.lastIndex = 0;
			if (pattern.test(lines[i])) {
				if (lines.length > 0) console.log(`${relative(".", file)}:${i + 1}: ${lines[i].trim().slice(0, 200)}`);
				count++;
			}
		}
	}
	if (count >= max) break;
}
console.error(`[search] ${count} file hit(s) (${files.length} files scanned)`);
