import { describe, expect, it } from 'vitest';
import { SITE_URL, shareClipboardText, shareText, xIntentUrl } from './share';

const input = { stageNo: '2-A', stageName: 'レシピサイト渓谷', rank: 'S' as const, score: 48720, misclicks: 0, title: '閉じる職人' };

describe('share', () => {
  it('本文にステージ・ランク・スコア・誤クリック・称号が入る', () => {
    const t = shareText(input);
    expect(t).toContain('STAGE 2-A レシピサイト渓谷');
    expect(t).toContain('ランクS');
    expect(t).toContain('48720');
    expect(t).toContain('誤クリック 0回');
    expect(t).toContain('「閉じる職人」');
  });

  it('X の投稿画面の URL に本文・URL・ハッシュタグがエンコードされて入る', () => {
    const u = new URL(xIntentUrl(input));
    expect(u.origin + u.pathname).toBe('https://x.com/intent/post');
    expect(u.searchParams.get('text')).toBe(shareText(input));
    expect(u.searchParams.get('url')).toBe(SITE_URL);
    expect(u.searchParams.get('hashtags')).toBe('STRIKEX');
  });

  it('コピー用の文面にはハッシュタグと URL も入る', () => {
    const c = shareClipboardText(input);
    expect(c).toContain('#STRIKEX');
    expect(c.endsWith(SITE_URL)).toBe(true);
  });
});
