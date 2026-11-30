import type { Rank } from './types';

export const SITE_URL = 'https://turntuptechnologies-ai.github.io/strike-x/';
export const HASHTAG = 'STRIKEX';

export interface ClearShare {
  stageNo: string;
  stageName: string;
  rank: Rank;
  score: number;
  misclicks: number;
  title: string;
  hard?: boolean;
}

export interface GameOverShare {
  stageNo: string;
  stageName: string;
  kills: number;
  misclicks: number;
  score: number;
  hard?: boolean;
}

/** クリア時の投稿本文（URL・ハッシュタグは含めない） */
export function shareText(s: ClearShare): string {
  return [
    `STRIKE X ― STAGE ${s.stageNo} ${s.stageName}${s.hard ? '【HARD】' : ''} をランク${s.rank}でクリア！`,
    `スコア ${s.score} ／ 誤クリック ${s.misclicks}回`,
    `称号「${s.title}」`,
  ].join('\n');
}

/** ゲームオーバー時の投稿本文（URL・ハッシュタグは含めない） */
export function gameOverText(s: GameOverShare): string {
  return [
    `STRIKE X ― STAGE ${s.stageNo} ${s.stageName}${s.hard ? '【HARD】' : ''} で画面が広告に埋め尽くされました…`,
    `撃墜 ${s.kills} ／ 誤クリック ${s.misclicks}回 ／ スコア ${s.score}`,
    '本物の×、見抜けますか？',
  ].join('\n');
}

/** X の投稿画面（Web Intent）の URL */
export function xIntentUrl(text: string, url = SITE_URL): string {
  const q = new URLSearchParams({ text, url, hashtags: HASHTAG });
  return `https://x.com/intent/post?${q.toString()}`;
}

/** コピー用（他の SNS に貼る）の全文 */
export function clipboardText(text: string, url = SITE_URL): string {
  return `${text}\n#${HASHTAG}\n${url}`;
}
