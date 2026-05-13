import { encode } from 'gpt-tokenizer';

/**
 * テキストを GPT-4/Copilot が使用する cl100k_base エンコーディングでトークン数に変換する
 */
export function countTokens(text: string): number {
  return encode(text).length;
}
