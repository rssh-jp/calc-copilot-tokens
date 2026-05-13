import * as vscode from 'vscode';

export interface CostBreakdown {
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
  inputCost: number;
  outputCost: number;
  totalCost: number;
  currencySymbol: string;
  inputPricePer1M: number;
  outputPricePer1M: number;
}

export function calculateCost(inputTokens: number, outputTokens: number): CostBreakdown {
  const config = vscode.workspace.getConfiguration('calc-copilot-tokens');
  const inputPricePer1M = config.get<number>('inputTokenPricePer1M', 750);
  const outputPricePer1M = config.get<number>('outputTokenPricePer1M', 2250);
  const currencySymbol = config.get<string>('currencySymbol', '¥');

  const inputCost = (inputTokens / 1_000_000) * inputPricePer1M;
  const outputCost = (outputTokens / 1_000_000) * outputPricePer1M;

  return {
    inputTokens,
    outputTokens,
    totalTokens: inputTokens + outputTokens,
    inputCost,
    outputCost,
    totalCost: inputCost + outputCost,
    currencySymbol,
    inputPricePer1M,
    outputPricePer1M,
  };
}

export function formatCost(breakdown: CostBreakdown): string {
  return `${breakdown.currencySymbol}${breakdown.totalCost.toFixed(3)}`;
}
