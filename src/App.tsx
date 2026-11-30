import { useCallback, useEffect, useState } from 'react';
import { setMuted } from './game/audio';
import { rankFor } from './game/rules';
import { type SaveData, loadSave, mergeDex, recordClear, writeSave } from './game/save';
import type { Rank, RunStats, Settings, StageId } from './game/types';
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
  | { name: 'play'; stage: StageId; key: number }
  | { name: 'result'; stage: StageId; stats: RunStats; rank: Rank; newBest: boolean; discovered: string[] };

export type Go = (s: Screen) => void;

export default function App() {
  const [save, setSave] = useState<SaveData>(() => loadSave());
  const [screen, setScreen] = useState<Screen>({ name: 'title' });

  useEffect(() => writeSave(save), [save]);
  useEffect(() => setMuted(save.settings.mute), [save.settings.mute]);
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [screen.name]);

  const go: Go = useCallback((s) => setScreen(s), []);

  const play = useCallback((stage: StageId) => setScreen({ name: 'play', stage, key: Date.now() }), []);

  const onSettings = useCallback((settings: Settings) => setSave((d) => ({ ...d, settings })), []);

  const onClear = useCallback(
    (stage: StageId, stats: RunStats) => {
      const rank = rankFor(stats);
      const newBest = stats.score > (save.best[stage] ?? 0);
      setSave((d) => recordClear(d, stage, rank, stats.score, stats.discovered));
      setScreen({ name: 'result', stage, stats, rank, newBest, discovered: stats.discovered });
    },
    [save.best],
  );

  const onDiscover = useCallback((found: string[]) => {
    if (found.length) setSave((d) => ({ ...d, dex: mergeDex(d.dex, found) }));
  }, []);

  switch (screen.name) {
    case 'title':
      return <Title save={save} go={go} play={play} />;
    case 'stages':
      return <Stages save={save} go={go} play={play} focus={screen.focus} />;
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
          save={save}
          go={go}
          retry={() => play(screen.stage)}
          onClear={(stats) => onClear(screen.stage, stats)}
          onDiscover={onDiscover}
          onSettings={onSettings}
        />
      );
    case 'result':
      return <Result {...screen} save={save} go={go} play={play} />;
  }
}
