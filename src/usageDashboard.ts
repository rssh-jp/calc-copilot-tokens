import * as vscode from 'vscode';
import { SessionStorage, UsageRecord } from './sessionStorage';
import { calculateCost } from './costCalculator';

interface PeriodSummary {
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
  cost: number;
}

export class UsageDashboard {
  private static panel: vscode.WebviewPanel | undefined;

  static show(context: vscode.ExtensionContext, storage: SessionStorage): void {
    if (UsageDashboard.panel) {
      UsageDashboard.panel.reveal();
    } else {
      UsageDashboard.panel = vscode.window.createWebviewPanel(
        'copilotTokenUsage',
        'Copilot トークン使用状況',
        vscode.ViewColumn.One,
        { enableScripts: false }
      );
      UsageDashboard.panel.onDidDispose(
        () => {
          UsageDashboard.panel = undefined;
        },
        null,
        context.subscriptions
      );
    }
    UsageDashboard.panel.webview.html = UsageDashboard.buildHtml(storage);
  }

  static refresh(storage: SessionStorage): void {
    if (!UsageDashboard.panel) {
      return;
    }
    UsageDashboard.panel.webview.html = UsageDashboard.buildHtml(storage);
  }

  private static buildHtml(storage: SessionStorage): string {
    const today = new Date();
    const todayStr = today.toISOString().split('T')[0];

    // 今週の月曜日
    const dayOfWeek = today.getDay();
    const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
    const weekStart = new Date(today);
    weekStart.setDate(today.getDate() + diffToMonday);
    const weekStartStr = weekStart.toISOString().split('T')[0];

    // 今月の1日
    const monthStartStr = todayStr.substring(0, 7) + '-01';

    const toSummary = (records: UsageRecord[]): PeriodSummary => {
      const inputTokens = records.reduce((s, r) => s + r.inputTokens, 0);
      const outputTokens = records.reduce((s, r) => s + r.outputTokens, 0);
      const cost = calculateCost(inputTokens, outputTokens);
      return { inputTokens, outputTokens, totalTokens: inputTokens + outputTokens, cost: cost.totalCost };
    };

    const todaySummary = toSummary(storage.getByDateRange(todayStr, todayStr));
    const weekSummary = toSummary(storage.getByDateRange(weekStartStr, todayStr));
    const monthSummary = toSummary(storage.getByDateRange(monthStartStr, todayStr));

    const config = vscode.workspace.getConfiguration('calc-copilot-tokens');
    const currencySymbol = config.get<string>('currencySymbol', '¥');
    const inputPricePer1M = config.get<number>('inputTokenPricePer1M', 750);
    const outputPricePer1M = config.get<number>('outputTokenPricePer1M', 2250);

    const recentRecords = storage
      .getAll()
      .sort((a, b) => b.date.localeCompare(a.date))
      .slice(0, 30);

    const tableRows = recentRecords
      .map((r) => {
        const cost = calculateCost(r.inputTokens, r.outputTokens);
        return `
          <tr>
            <td>${r.date}</td>
            <td class="num">${r.inputTokens.toLocaleString()}</td>
            <td class="num">${r.outputTokens.toLocaleString()}</td>
            <td class="num">${(r.inputTokens + r.outputTokens).toLocaleString()}</td>
            <td class="num">${currencySymbol}${cost.totalCost.toFixed(3)}</td>
          </tr>`;
      })
      .join('');

    const cardHtml = (label: string, s: PeriodSummary) => `
      <div class="card">
        <div class="card-label">${label}</div>
        <div class="card-total">${s.totalTokens.toLocaleString()} <span class="unit">tokens</span></div>
        <div class="card-detail">
          入力 ${s.inputTokens.toLocaleString()} / 出力 ${s.outputTokens.toLocaleString()}
        </div>
        <div class="card-cost">${currencySymbol}${s.cost.toFixed(3)}</div>
      </div>`;

    return `<!DOCTYPE html>
<html lang="ja">
<head>
<meta charset="UTF-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline';">
<meta name="viewport" content="width=device-width,initial-scale=1.0">
<title>Copilot トークン使用状況</title>
<style>
  body {
    font-family: var(--vscode-font-family);
    font-size: var(--vscode-font-size);
    color: var(--vscode-foreground);
    background: var(--vscode-editor-background);
    padding: 24px;
    margin: 0;
  }
  h1 { font-size: 1.4em; margin-bottom: 8px; }
  h2 { font-size: 1.1em; margin: 28px 0 12px; border-bottom: 1px solid var(--vscode-panel-border); padding-bottom: 4px; }
  .cards { display: flex; gap: 16px; flex-wrap: wrap; }
  .card {
    background: var(--vscode-editor-inactiveSelectionBackground);
    border: 1px solid var(--vscode-panel-border);
    border-radius: 6px;
    padding: 16px 20px;
    min-width: 200px;
  }
  .card-label { font-size: 0.85em; color: var(--vscode-descriptionForeground); margin-bottom: 6px; }
  .card-total { font-size: 1.8em; font-weight: bold; }
  .unit { font-size: 0.55em; font-weight: normal; color: var(--vscode-descriptionForeground); }
  .card-detail { font-size: 0.8em; color: var(--vscode-descriptionForeground); margin-top: 4px; }
  .card-cost { font-size: 1.2em; color: var(--vscode-charts-green); margin-top: 8px; font-weight: bold; }
  table { border-collapse: collapse; width: 100%; }
  th, td { padding: 6px 12px; text-align: left; border-bottom: 1px solid var(--vscode-panel-border); }
  th { color: var(--vscode-descriptionForeground); font-weight: normal; font-size: 0.85em; }
  .num { text-align: right; font-variant-numeric: tabular-nums; }
  .note {
    font-size: 0.82em;
    color: var(--vscode-descriptionForeground);
    background: var(--vscode-textBlockQuote-background);
    border-left: 3px solid var(--vscode-textBlockQuote-border);
    padding: 8px 12px;
    margin-top: 8px;
    border-radius: 2px;
  }
  .price-row { display: flex; gap: 24px; flex-wrap: wrap; margin-top: 8px; }
  .price-item { font-size: 0.85em; }
</style>
</head>
<body>
<h1>Copilot トークン使用状況</h1>
<div class="note">
  ⚠️ <strong>@tokens チャット参加者経由のリクエストのみ</strong>が集計対象です。
  通常の Copilot Chat の使用量は GitHub API では取得できないため、
  <code>@tokens</code> を使ったときのみ正確に計測されます。
</div>

<h2>使用量サマリー</h2>
<div class="cards">
  ${cardHtml('今日', todaySummary)}
  ${cardHtml('今週', weekSummary)}
  ${cardHtml('今月', monthSummary)}
</div>

<h2>料金設定（推定）</h2>
<div class="price-row">
  <div class="price-item">入力トークン: <strong>${currencySymbol}${inputPricePer1M.toLocaleString()} / 1M tokens</strong></div>
  <div class="price-item">出力トークン: <strong>${currencySymbol}${outputPricePer1M.toLocaleString()} / 1M tokens</strong></div>
</div>
<div class="note">設定変更: VS Code 設定 → <code>calc-copilot-tokens.inputTokenPricePer1M</code> / <code>outputTokenPricePer1M</code></div>

<h2>日別使用量（直近30日）</h2>
${
  recentRecords.length === 0
    ? '<p style="color:var(--vscode-descriptionForeground)">まだデータがありません。<code>@tokens</code> を使って Copilot に質問すると記録されます。</p>'
    : `<table>
        <thead><tr><th>日付</th><th class="num">入力 tokens</th><th class="num">出力 tokens</th><th class="num">合計 tokens</th><th class="num">推定コスト</th></tr></thead>
        <tbody>${tableRows}</tbody>
      </table>`
}
</body>
</html>`;
  }
}
