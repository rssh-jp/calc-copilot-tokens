import * as vscode from 'vscode';
import { countTokens } from './tokenCounter';
import { getCopilotSubscriptionInfo } from './githubApi';
import { TokenStatusBarItem } from './statusBarItem';
import { SessionStorage } from './sessionStorage';
import { registerChatParticipant } from './chatParticipant';
import { UsageDashboard } from './usageDashboard';

export function activate(context: vscode.ExtensionContext): void {
  const storage = new SessionStorage(context.globalState);

  new TokenStatusBarItem(context);
  registerChatParticipant(context, storage);

  context.subscriptions.push(
    vscode.commands.registerCommand('calc-copilot-tokens.countSelection', () => {
      const editor = vscode.window.activeTextEditor;
      if (!editor) {
        vscode.window.showInformationMessage('エディタが開かれていません');
        return;
      }
      const selection = editor.selection;
      if (selection.isEmpty) {
        vscode.window.showInformationMessage('テキストを選択してください');
        return;
      }
      const text = editor.document.getText(selection);
      const count = countTokens(text);
      vscode.window.showInformationMessage(
        `選択テキスト: ${count.toLocaleString()} トークン（${text.length.toLocaleString()} 文字）`
      );
    }),

    vscode.commands.registerCommand('calc-copilot-tokens.countFile', () => {
      const editor = vscode.window.activeTextEditor;
      if (!editor) {
        vscode.window.showInformationMessage('エディタが開かれていません');
        return;
      }
      const text = editor.document.getText();
      const count = countTokens(text);
      vscode.window.showInformationMessage(
        `ファイル全体: ${count.toLocaleString()} トークン（${text.length.toLocaleString()} 文字）`
      );
    }),

    vscode.commands.registerCommand('calc-copilot-tokens.countFromInput', async () => {
      const input = await vscode.window.showInputBox({
        prompt: 'トークン数を計算するテキストを入力してください',
        placeHolder: 'ここにテキストを貼り付け...',
      });
      if (input === undefined) {
        return;
      }
      const count = countTokens(input);
      vscode.window.showInformationMessage(
        `入力テキスト: ${count.toLocaleString()} トークン（${input.length.toLocaleString()} 文字）`
      );
    }),

    vscode.commands.registerCommand('calc-copilot-tokens.showGitHubUsage', async () => {
      await vscode.window.withProgress(
        {
          location: vscode.ProgressLocation.Notification,
          title: 'GitHub Copilot 情報を取得中...',
        },
        async () => {
          const info = await getCopilotSubscriptionInfo();
          if (!info) {
            vscode.window.showWarningMessage(
              'Copilot 情報を取得できませんでした。GitHub 認証を確認してください。'
            );
            return;
          }

          const lines: string[] = [
            `Copilot: ${info.enabled ? '有効' : '無効'}`,
            `プラン: ${info.planName}`,
          ];
          if (info.assignedAt) {
            lines.push(
              `開始日: ${new Date(info.assignedAt).toLocaleDateString('ja-JP')}`
            );
          }

          const note =
            '※ GitHub API では個人のトークン消費量は現在非公開のため、サブスク情報のみ取得しています。';
          vscode.window
            .showInformationMessage(lines.join(' | '), '詳細メモ')
            .then((selected) => {
              if (selected === '詳細メモ') {
                vscode.window.showInformationMessage(note);
              }
            });
        }
      );
    }),

    vscode.commands.registerCommand('calc-copilot-tokens.showDashboard', () => {
      UsageDashboard.show(context, storage);
    }),

    vscode.commands.registerCommand('calc-copilot-tokens.clearData', async () => {
      const answer = await vscode.window.showWarningMessage(
        '使用量データをすべてリセットしますか？この操作は元に戻せません。',
        { modal: true },
        'リセットする'
      );
      if (answer === 'リセットする') {
        await storage.clear();
        UsageDashboard.refresh(storage);
        vscode.window.showInformationMessage('使用量データをリセットしました。');
      }
    })
  );
}

export function deactivate(): void {}
