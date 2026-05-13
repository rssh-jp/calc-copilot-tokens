import * as vscode from 'vscode';
import { countTokens } from './tokenCounter';

export class TokenStatusBarItem {
  private readonly item: vscode.StatusBarItem;

  constructor(context: vscode.ExtensionContext) {
    this.item = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Right, 100);
    this.item.command = 'calc-copilot-tokens.countSelection';
    this.item.tooltip = 'テキストを選択するとトークン数が表示されます（クリックで確認）';
    context.subscriptions.push(this.item);

    context.subscriptions.push(
      vscode.window.onDidChangeTextEditorSelection(this.update, this),
      vscode.window.onDidChangeActiveTextEditor(this.update, this)
    );

    this.update();
  }

  private update(): void {
    const editor = vscode.window.activeTextEditor;
    if (!editor) {
      this.item.hide();
      return;
    }

    const selection = editor.selection;
    if (selection.isEmpty) {
      this.item.text = '$(symbol-numeric) Tokens';
      this.item.show();
      return;
    }

    const selectedText = editor.document.getText(selection);
    const tokenCount = countTokens(selectedText);
    this.item.text = `$(symbol-numeric) ${tokenCount.toLocaleString()} tokens`;
    this.item.show();
  }
}
