import { WEEKDAY_LABELS } from "../analyzers/heatmapAnalyzer.js";
import type { ArchaeologyReport } from "../types.js";

const HEAT_CHARS = [" ", ".", ":", "*", "#"] as const;

function heatChar(count: number, maxCount: number): string {
  if (count <= 0 || maxCount <= 0) {
    return HEAT_CHARS[0];
  }
  const ratio = count / maxCount;
  const idx = Math.min(HEAT_CHARS.length - 1, Math.max(1, Math.ceil(ratio * (HEAT_CHARS.length - 1))));
  return HEAT_CHARS[idx] ?? "#";
}

function pct(value: number): string {
  return `${(value * 100).toFixed(1)}%`;
}

export function formatJsonReport(report: ArchaeologyReport): string {
  return JSON.stringify(report, null, 2) + "\n";
}

export function formatMarkdownReport(report: ArchaeologyReport): string {
  const lines: string[] = [];
  lines.push("# Git Archaeology Report");
  lines.push("");
  lines.push(`- **Repository:** \`${report.repository}\``);
  if (report.since) {
    lines.push(`- **Since:** \`${report.since}\``);
  }
  lines.push(`- **Commits analyzed:** ${report.commitCount}`);
  lines.push(`- **Unique authors:** ${report.authorCount}`);
  lines.push(`- **Unique files touched:** ${report.fileCount}`);
  lines.push("");

  lines.push("## Churn Hotspots");
  lines.push("");
  if (report.churnHotspots.length === 0) {
    lines.push("_No file changes found._");
  } else {
    lines.push("| File | Commits | +Lines | -Lines | Churn Score |");
    lines.push("| --- | ---: | ---: | ---: | ---: |");
    for (const row of report.churnHotspots) {
      lines.push(`| \`${row.path}\` | ${row.commits} | ${row.insertions} | ${row.deletions} | ${row.churnScore.toFixed(2)} |`);
    }
  }
  lines.push("");

  lines.push("## Co-Change Coupling Graph");
  lines.push("");
  if (report.couplingEdges.length === 0) {
    lines.push("_No co-change pairs met the minimum threshold._");
  } else {
    lines.push("| File A | File B | Shared | Support | Confidence |");
    lines.push("| --- | --- | ---: | ---: | ---: |");
    for (const edge of report.couplingEdges) {
      lines.push(`| \`${edge.fileA}\` | \`${edge.fileB}\` | ${edge.sharedCommits} | ${pct(edge.support)} | ${pct(edge.confidence)} |`);
    }
  }
  lines.push("");

  lines.push("## Directory Bus-Factor");
  lines.push("");
  if (report.busFactors.length === 0) {
    lines.push("_No directory ownership data._");
  } else {
    lines.push("| Directory | Commits | Authors | Bus-Factor | Top Author Share |");
    lines.push("| --- | ---: | ---: | ---: | ---: |");
    for (const bf of report.busFactors) {
      lines.push(`| \`${bf.directory}\` | ${bf.totalCommits} | ${bf.uniqueAuthors} | ${bf.busFactor} | ${pct(bf.topAuthorShare)} |`);
    }
  }
  lines.push("");

  lines.push("## Activity Heatmap (UTC Weekday x Hour)");
  lines.push("");
  lines.push(`Peak window: **${report.heatmap.peakWeekday} ${String(report.heatmap.peakHour).padStart(2, "0")}:00 UTC** (${report.heatmap.peakCount} commits)`);
  lines.push("");
  lines.push("```text");
  lines.push("Day | 00 01 02 03 04 05 06 07 08 09 10 11 12 13 14 15 16 17 18 19 20 21 22 23");
  lines.push("----+------------------------------------------------------------------------");
  for (let d = 0; d < 7; d += 1) {
    const row = report.heatmap.byWeekdayHour[d] ?? [];
    const cells = Array.from({ length: 24 }, (_, h) => ` ${heatChar(row[h] ?? 0, report.heatmap.peakCount)} `).join("");
    lines.push(`${WEEKDAY_LABELS[d]} |${cells}`);
  }
  lines.push("```");
  lines.push("");

  return lines.join("\n");
}
