# calc-copilot-tokens

GitHub Copilot のトークン使用量を計算・追跡する VS Code 拡張機能。  
将来のトークン消費型料金体系に備えて、日々の使用量とコスト試算を記録します。

## 機能

- **`@tokens` チャット参加者** — Copilot に質問しながらトークン数を自動記録
- **ステータスバー表示** — テキストを選択すると右下にリアルタイムでトークン数を表示
- **使用状況ダッシュボード** — 今日・今週・今月の合計トークン数と推定コストを確認
- **コマンド** — ファイル全体・選択テキスト・任意入力のトークン数を即計測

## インストール

### 1. リポジトリをクローン

```bash
git clone https://github.com/rssh-jp/calc-copilot-tokens.git
cd calc-copilot-tokens
```

### 2. 依存パッケージをインストール

```bash
npm install
```

### 3. VSIX ファイルを生成

```bash
npm run package
```

`calc-copilot-tokens-0.0.1.vsix` が生成されます。

### 4. VS Code にインストール

**方法 A: コマンドラインから**

```bash
code --install-extension calc-copilot-tokens-0.0.1.vsix
```

**方法 B: GUI から**

1. 拡張機能パネル（`Ctrl+Shift+X`）を開く
2. 右上の `…` → **「VSIXからインストール...」**
3. 生成した `.vsix` ファイルを選択

### 5. ウィンドウをリロード

`Ctrl+Shift+P` → `Developer: Reload Window`

## 使い方

### @tokens でチャットしながら記録する

Copilot Chat で `@tokens` を使って質問すると、入力・出力トークン数が自動記録されます。

```
@tokens TypeScript の interface と type の違いは？
```

回答の末尾にトークン数と推定コストが表示されます。

> **注意:** 通常の Copilot Chat（`@tokens` なし）は VS Code API の制限により自動追跡できません。

### ステータスバーでテキストのトークン数を確認する

エディタ上でテキストを選択すると、右下のステータスバーにトークン数が自動表示されます。

### コマンドパレットから使う

`Ctrl+Shift+P` で以下のコマンドが使えます。

| コマンド | 説明 |
|----------|------|
| `Copilot Tokens: 選択テキストのトークン数を表示` | 選択範囲のトークン数をポップアップ表示 |
| `Copilot Tokens: ファイル全体のトークン数を表示` | 開いているファイル全体を計測 |
| `Copilot Tokens: テキストを入力してトークン数を計算` | テキストを貼り付けて計測 |
| `Copilot Tokens: 使用状況ダッシュボードを開く` | 日別・月別の使用量とコスト試算を表示 |
| `Copilot Tokens: GitHub Copilot サブスクリプション情報を表示` | プラン情報を取得 |
| `Copilot Tokens: 使用量データをリセット` | 記録をすべて削除 |

## 料金設定

VS Code の設定（`Ctrl+,`）から単価を変更できます。

| 設定キー | デフォルト | 説明 |
|----------|-----------|------|
| `calc-copilot-tokens.inputTokenPricePer1M` | 750 | 入力トークン単価（通貨単位 / 1M tokens） |
| `calc-copilot-tokens.outputTokenPricePer1M` | 2250 | 出力トークン単価（通貨単位 / 1M tokens） |
| `calc-copilot-tokens.currencySymbol` | ¥ | 通貨記号 |

デフォルト値は GPT-4 相当（$5/$15 per 1M tokens × ¥150）を想定しています。  
実際の Copilot 料金が公表されたら設定を更新してください。

## 開発

```bash
# TypeScript の型チェック
npm run compile

# バンドルビルド
npm run bundle

# ウォッチモード
npm run watch
```

## 動作要件

- VS Code 1.90.0 以上
- GitHub Copilot が有効なアカウント
