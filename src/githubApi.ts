import * as vscode from 'vscode';

export interface CopilotSubscriptionInfo {
  enabled: boolean;
  planName: string;
  assignedAt?: string;
}

/**
 * GitHub API から個人の Copilot サブスクリプション情報を取得する
 * 注意: 現時点の GitHub API では個人のトークン消費量は取得不可。
 *       サブスクリプションの有効/無効・プラン名のみ取得できる。
 */
export async function getCopilotSubscriptionInfo(): Promise<CopilotSubscriptionInfo | null> {
  let session: vscode.AuthenticationSession;
  try {
    session = await vscode.authentication.getSession('github', ['read:user'], {
      createIfNone: true,
    });
  } catch {
    return null;
  }

  const response = await fetch('https://api.github.com/user/copilot', {
    headers: {
      Authorization: `Bearer ${session.accessToken}`,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
    },
  });

  if (response.status === 404) {
    return { enabled: false, planName: 'なし（未加入）' };
  }
  if (!response.ok) {
    return null;
  }

  const data = (await response.json()) as Record<string, unknown>;
  const plan = data['plan'] as Record<string, unknown> | undefined;
  return {
    enabled: (data['enabled'] as boolean | undefined) ?? true,
    planName: (plan?.['name'] as string | undefined) ?? 'unknown',
    assignedAt: data['created_at'] as string | undefined,
  };
}
