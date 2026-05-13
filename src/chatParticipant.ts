import * as vscode from 'vscode';
import { countTokens } from './tokenCounter';
import { SessionStorage } from './sessionStorage';
import { calculateCost, formatCost } from './costCalculator';

export function registerChatParticipant(
  context: vscode.ExtensionContext,
  storage: SessionStorage
): void {
  // vscode.chat は VS Code 1.90+ で利用可能
  if (!('chat' in vscode)) {
    return;
  }

  const participant = vscode.chat.createChatParticipant(
    'calc-copilot-tokens.tracker',
    async (
      request: vscode.ChatRequest,
      _chatContext: vscode.ChatContext,
      stream: vscode.ChatResponseStream,
      token: vscode.CancellationToken
    ) => {
      const models = await vscode.lm.selectChatModels({ vendor: 'copilot' });
      if (models.length === 0) {
        stream.markdown('❌ Copilot モデルが利用できません。GitHub Copilot が有効か確認してください。');
        return {};
      }

      const model = models[0];
      const userMessage = request.prompt;
      if (!userMessage.trim()) {
        stream.markdown('メッセージを入力してください。');
        return {};
      }

      // 入力トークンをカウント（ユーザーメッセージ + コンテキスト履歴）
      let contextText = '';
      for (const turn of _chatContext.history) {
        if (turn instanceof vscode.ChatRequestTurn) {
          contextText += turn.prompt + '\n';
        } else if (turn instanceof vscode.ChatResponseTurn) {
          for (const part of turn.response) {
            if (part instanceof vscode.ChatResponseMarkdownPart) {
              contextText += part.value.value + '\n';
            }
          }
        }
      }
      const inputTokens = countTokens(contextText + userMessage);

      // LM に送信してレスポンスをストリーム
      const messages = [vscode.LanguageModelChatMessage.User(userMessage)];
      let outputText = '';

      try {
        const response = await model.sendRequest(messages, {}, token);
        for await (const chunk of response.stream) {
          if (chunk instanceof vscode.LanguageModelTextPart) {
            outputText += chunk.value;
            stream.markdown(chunk.value);
          }
        }
      } catch (err) {
        if (err instanceof vscode.LanguageModelError) {
          stream.markdown(`❌ エラー: ${err.message}`);
          return {};
        }
        throw err;
      }

      const outputTokens = countTokens(outputText);
      await storage.addUsage(inputTokens, outputTokens);

      const cost = calculateCost(inputTokens, outputTokens);
      stream.markdown(
        `\n\n---\n` +
          `**このリクエスト** | ` +
          `入力: ${inputTokens.toLocaleString()} tokens / ` +
          `出力: ${outputTokens.toLocaleString()} tokens | ` +
          `推定コスト: ${formatCost(cost)}`
      );

      return {};
    }
  );

  participant.iconPath = new vscode.ThemeIcon('symbol-numeric');
  context.subscriptions.push(participant);
}
