import type { Rank } from './types';

export const SITE_URL = 'https://turntuptechnologies-ai.github.io/strike-x/';
export const HASHTAG = 'STRIKEX';

export interface ShareInput {
  stageNo: string;
  stageName: string;
  rank: Rank;
  score: number;
  misclicks: number;
  title: string;
}

/** 投稿本文（URL・ハッシュタグは含めない） */
export function shareText(s: ShareInput): string {
  return [
    `STRIKE X ― STAGE ${s.stageNo} ${s.stageName} をランク${s.rank}でクリア！`,
    `スコア ${s.score} ／ 誤クリック ${s.misclicks}回`,
    `称号「${s.title}」`,
  ].join('\n');
}

/** X の投稿画面（Web Intent）の URL */
export function xIntentUrl(s: ShareInput, url = SITE_URL): string {
  const q = new URLSearchParams({ text: shareText(s), url, hashtags: HASHTAG });
  return `https://x.com/intent/post?${q.toString()}`;
}

/** コピー用（他の SNS に貼る）の全文 */
export function shareClipboardText(s: ShareInput, url = SITE_URL): string {
  return `${shareText(s)}\n#${HASHTAG}\n${url}`;
}
