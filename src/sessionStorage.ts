import * as vscode from 'vscode';

export interface UsageRecord {
  date: string; // YYYY-MM-DD
  inputTokens: number;
  outputTokens: number;
}

const STORAGE_KEY = 'tokenUsageByDate';

export class SessionStorage {
  constructor(private readonly globalState: vscode.Memento) {}

  async addUsage(inputTokens: number, outputTokens: number): Promise<void> {
    const date = new Date().toISOString().split('T')[0];
    const all = this.getAll();
    const existing = all.find((r) => r.date === date);
    if (existing) {
      existing.inputTokens += inputTokens;
      existing.outputTokens += outputTokens;
    } else {
      all.push({ date, inputTokens, outputTokens });
    }
    await this.globalState.update(STORAGE_KEY, all);
  }

  getAll(): UsageRecord[] {
    return this.globalState.get<UsageRecord[]>(STORAGE_KEY, []);
  }

  getByDateRange(startDate: string, endDate: string): UsageRecord[] {
    return this.getAll().filter((r) => r.date >= startDate && r.date <= endDate);
  }

  async clear(): Promise<void> {
    await this.globalState.update(STORAGE_KEY, []);
  }
}
