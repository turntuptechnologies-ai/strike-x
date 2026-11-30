import { useCallback, useEffect, useState } from 'react';
import { setMuted } from './game/audio';
import { rankFor } from './game/rules';
import { type SaveData, loadSave, mergeDex, recordClear, records, writeSave } from './game/save';
import type { Difficulty, Rank, RunStats, Settings, StageId } from './game/types';
import { Dex } from './screens/Dex';
import { HowTo } from './screens/HowTo';
import { Play } from './screens/Play';
import { Ranking } from './screens/Ranking';
import { Result } from './screens/Result';
import { Stages } from './screens/Stages';
import { Title } from './screens/Title';

export type Screen =
  | { name: 'title' }
  | { name: 'stages'; focus?: StageId }
  | { name: 'howto' }
  | { name: 'dex' }
  | { name: 'ranking' }
  | { name: 'play'; stage: StageId; key: number; difficulty: Difficulty }
  | { name: 'result'; stage: StageId; stats: RunStats; rank: Rank; newBest: boolean; discovered: string[]; difficulty: Difficulty };

export type Go = (s: Screen) => void;
export type PlayFn = (s: StageId, difficulty?: Difficulty) => void;

export default function App() {
  const [save, setSave] = useState<SaveData>(() => loadSave());
  const [screen, setScreen] = useState<Screen>({ name: 'title' });

  useEffect(() => writeSave(save), [save]);
  useEffect(() => setMuted(save.settings.mute), [save.settings.mute]);
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [screen.name]);

  const go: Go = useCallback((s) => setScreen(s), []);

  const play: PlayFn = useCallback(
    (stage, difficulty) => setScreen({ name: 'play', stage, key: Date.now(), difficulty: difficulty ?? save.difficulty }),
    [save.difficulty],
  );

  const setDifficulty = useCallback((difficulty: Difficulty) => setSave((d) => ({ ...d, difficulty })), []);

  const onSettings = useCallback((settings: Settings) => setSave((d) => ({ ...d, settings })), []);

  const onClear = useCallback(
    (stage: StageId, stats: RunStats, difficulty: Difficulty) => {
      const rank = rankFor(stats);
      const newBest = stats.score > (records(save, difficulty).best[stage] ?? 0);
      setSave((d) => recordClear(d, stage, rank, stats.score, stats.discovered, difficulty));
      setScreen({ name: 'result', stage, stats, rank, newBest, discovered: stats.discovered, difficulty });
    },
    [save],
  );

  const onDiscover = useCallback((found: string[]) => {
    if (found.length) setSave((d) => ({ ...d, dex: mergeDex(d.dex, found) }));
  }, []);

  switch (screen.name) {
    case 'title':
      return <Title save={save} go={go} play={play} />;
    case 'stages':
      return <Stages save={save} go={go} play={play} focus={screen.focus} onDifficulty={setDifficulty} />;
    case 'howto':
      return <HowTo go={go} />;
    case 'dex':
      return <Dex save={save} go={go} />;
    case 'ranking':
      return <Ranking save={save} go={go} />;
    case 'play':
      return (
        <Play
          key={screen.key}
          stageId={screen.stage}
          difficulty={screen.difficulty}
          save={save}
          go={go}
          retry={() => play(screen.stage, screen.difficulty)}
          onClear={(stats) => onClear(screen.stage, stats, screen.difficulty)}
          onDiscover={onDiscover}
          onSettings={onSettings}
        />
      );
    case 'result':
      return <Result {...screen} save={save} go={go} play={play} />;
  }
}
