import { describe, expect, it } from 'vitest';
import { SITE_URL, clipboardText, gameOverText, shareText, xIntentUrl } from './share';

const clear = { stageNo: '2-A', stageName: 'レシピサイト渓谷', rank: 'S' as const, score: 48720, misclicks: 0, title: '閉じる職人' };
const over = { stageNo: '3', stageName: 'まとめブログ雲海', kills: 64, misclicks: 9, score: 12000 };

describe('share', () => {
  it('クリア時の本文にステージ・ランク・スコア・誤クリック・称号が入る', () => {
    const t = shareText(clear);
    expect(t).toContain('STAGE 2-A レシピサイト渓谷');
    expect(t).toContain('ランクS');
    expect(t).toContain('48720');
    expect(t).toContain('誤クリック 0回');
    expect(t).toContain('「閉じる職人」');
  });

  it('ゲームオーバー時の本文にステージ・撃墜・誤クリック・スコアが入る', () => {
    const t = gameOverText(over);
    expect(t).toContain('STAGE 3 まとめブログ雲海');
    expect(t).toContain('広告に埋め尽くされました');
    expect(t).toContain('撃墜 64');
    expect(t).toContain('誤クリック 9回');
    expect(t).toContain('スコア 12000');
  });

  it('X の投稿画面の URL に本文・URL・ハッシュタグがエンコードされて入る', () => {
    for (const text of [shareText(clear), gameOverText(over)]) {
      const u = new URL(xIntentUrl(text));
      expect(u.origin + u.pathname).toBe('https://x.com/intent/post');
      expect(u.searchParams.get('text')).toBe(text);
      expect(u.searchParams.get('url')).toBe(SITE_URL);
      expect(u.searchParams.get('hashtags')).toBe('STRIKEX');
    }
  });

  it('HARD のときは本文に【HARD】が入る', () => {
    expect(shareText({ ...clear, hard: true })).toContain('レシピサイト渓谷【HARD】');
    expect(gameOverText({ ...over, hard: true })).toContain('まとめブログ雲海【HARD】');
    expect(shareText(clear)).not.toContain('HARD');
  });

  it('コピー用の文面にはハッシュタグと URL も入る', () => {
    const c = clipboardText(gameOverText(over));
    expect(c).toContain('#STRIKEX');
    expect(c.endsWith(SITE_URL)).toBe(true);
  });
});
