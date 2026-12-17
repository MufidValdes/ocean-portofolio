/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useSyncExternalStore } from 'react';
import {
  Anchor,
  BookOpen,
  Compass,
  Image as ImageIcon,
  Moon,
  Music,
  Radio,
  ShieldAlert,
  Sun,
  Sunrise,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { TRANSLATIONS } from '../../config/i18n';
import { ISLANDS } from '../../config/islands';
import { usePreferences } from '../../context/PreferencesContext';
import { AUDIO_TRACKS, AudioTrackId, oceanAudio } from '../../lib/oceanAudio';
import { IslandId } from '../../types/content';

interface CompassDockProps {
  activeIsland: IslandId | null;
  targetIsland: IslandId | null;
  onSelectIsland: (id: IslandId) => void;
  oceanTime: 'day' | 'golden' | 'night';
  onChangeTime: (time: 'day' | 'golden' | 'night') => void;
  speedKnots: number;
  compassDeg: number;
  onOpenAdmin: () => void;
}

export const CompassDock: React.FC<CompassDockProps> = ({
  activeIsland,
  targetIsland,
  onSelectIsland,
  oceanTime,
  onChangeTime,
  speedKnots,
  compassDeg,
  onOpenAdmin,
}) => {
  const { language } = usePreferences();
  const t = TRANSLATIONS[language];
  const audioState = useSyncExternalStore(
    oceanAudio.subscribe,
    oceanAudio.getSnapshot,
    oceanAudio.getSnapshot
  );
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [audioMenuOpen, setAudioMenuOpen] = useState(false);

  const toggleSound = () => {
    oceanAudio.toggle();
  };

  const handleSelectTrack = (id: AudioTrackId) => {
    oceanAudio.setTrack(id, true);
  };

  const getCompassDirection = (deg: number) => {
    const cardinals = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
    const idx = Math.round(deg / 45) % 8;
    return cardinals[idx];
  };

  const islandIcon = (id: IslandId) => {
    switch (id) {
      case 'studio':
        return <Compass className="w-4 h-4" />;
      case 'gallery':
        return <ImageIcon className="w-4 h-4" />;
      case 'library':
        return <BookOpen className="w-4 h-4" />;
      case 'signal':
        return <Radio className="w-4 h-4" />;
    }
  };

  const currentTrackMeta =
    AUDIO_TRACKS.find((tr) => tr.id === audioState.track) || AUDIO_TRACKS[0];

  return (
    <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-30 w-full max-w-5xl px-4 pointer-events-auto">
      {/* Track & Volume Popover (no backdrop-blur over WebGL) */}
      {audioMenuOpen && !isCollapsed && (
        <div className="mb-2 mx-auto max-w-xs md:ml-auto md:mr-0 bg-slate-950/95 text-white border border-slate-800 rounded-2xl p-3.5 shadow-2xl space-y-3">
          <div className="flex items-center justify-between border-b border-slate-800 pb-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-100">
              <Music className="w-3.5 h-3.5 text-amber-400" />
              <span>{language === 'id' ? 'Musik & Suara Laut' : 'Ocean Soundtrack'}</span>
            </div>
            <button
              type="button"
              onClick={toggleSound}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
                audioState.isPlaying
                  ? 'bg-teal-500 text-slate-950'
                  : 'bg-slate-800 text-slate-300 hover:text-white'
              }`}
            >
              {audioState.isPlaying
                ? language === 'id'
                  ? 'Aktif'
                  : 'Playing'
                : language === 'id'
                ? 'Mati'
                : 'Muted'}
            </button>
          </div>

          <div className="space-y-1">
            {AUDIO_TRACKS.map((track) => {
              const active = audioState.track === track.id;
              return (
                <button
                  key={track.id}
                  type="button"
                  onClick={() => handleSelectTrack(track.id)}
                  className={`w-full text-left px-2.5 py-2 rounded-xl text-xs transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                    active
                      ? 'bg-teal-500/15 border border-teal-500/40 text-teal-200'
                      : 'hover:bg-slate-900 text-slate-300 border border-transparent'
                  }`}
                >
                  <div>
                    <div className="font-semibold">
                      {language === 'id' ? track.labelId : track.labelEn}
                    </div>
                    <div className="text-[11px] text-slate-400">
                      {language === 'id' ? track.subtitleId : track.subtitleEn}
                    </div>
                  </div>
                  {active && audioState.isPlaying && (
                    <span className="text-[10px] font-mono uppercase text-amber-300">
                      ON
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="pt-1 border-t border-slate-800 flex items-center gap-2.5">
            <Volume2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <input
              type="range"
              min={0}
              max={100}
              value={Math.round(audioState.volume * 100)}
              onChange={(e) => oceanAudio.setVolume(Number(e.target.value) / 100)}
              aria-label="Audio Volume"
              className="w-full accent-teal-400 cursor-pointer h-1.5"
            />
            <span className="text-[11px] font-mono tabular-nums text-slate-400 w-8 text-right">
              {Math.round(audioState.volume * 100)}%
            </span>
          </div>
        </div>
      )}

      {/* Collapse Toggle Handle */}
      <div className="flex justify-center mb-1">
        <button
          type="button"
          onClick={() => setIsCollapsed(!isCollapsed)}
          className="text-xs uppercase tracking-widest font-mono text-slate-100 bg-slate-950/90 px-3 py-1 rounded-t-lg border-t border-x border-slate-800 shadow-sm hover:bg-slate-900 transition-colors flex items-center gap-1.5 cursor-pointer"
        >
          <span>{isCollapsed ? t.oceanHud.showDock : t.oceanHud.hideDock}</span>
        </button>
      </div>

      {!isCollapsed && (
        <div className="bg-slate-950/92 text-white border border-slate-800 rounded-2xl p-2.5 shadow-2xl flex flex-col lg:flex-row items-center justify-between gap-2.5">
          {/* Telemetry: Compass & Knots */}
          <div className="flex items-center gap-4 px-3 py-1.5 bg-slate-900/90 rounded-xl border border-slate-800 text-xs font-mono shrink-0">
            <div className="flex items-center gap-1.5 text-amber-400">
              <Anchor className="w-3.5 h-3.5" />
              <span className="tabular-nums font-semibold">{speedKnots}</span>
              <span className="text-slate-400 text-[10px]">KTS</span>
            </div>
            <div className="h-3 w-px bg-slate-700" />
            <div className="flex items-center gap-1.5 text-teal-400">
              <Compass className="w-3.5 h-3.5" />
              <span className="tabular-nums font-semibold">
                {String(compassDeg).padStart(3, '0')}°
              </span>
              <span className="text-slate-400 text-[10px] font-bold">
                {getCompassDirection(compassDeg)}
              </span>
            </div>
          </div>

          {/* 4 Island Fast-Travel Buttons */}
          <div className="flex items-center gap-1.5 flex-wrap justify-center">
            {(Object.keys(ISLANDS) as IslandId[]).map((id) => {
              const island = ISLANDS[id];
              const isCurrent = activeIsland === id;
              const isSailingTo = targetIsland === id;

              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onSelectIsland(id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-medium flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    isCurrent
                      ? 'bg-teal-500 text-slate-950 font-semibold shadow-lg shadow-teal-500/20'
                      : isSailingTo
                      ? 'bg-amber-500/25 text-amber-200 border border-amber-500/50'
                      : 'bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-800'
                  }`}
                  title={island.tagline}
                >
                  {islandIcon(id)}
                  <span>{island.name}</span>
                  {isCurrent && (
                    <span className="text-[10px] font-mono uppercase text-slate-950 font-bold">
                      · {t.oceanHud.docked}
                    </span>
                  )}
                  {isSailingTo && (
                    <span className="text-[10px] font-mono uppercase text-amber-300">
                      · {t.oceanHud.sailing}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Right Controls: Sky presets, Music & Audio, Admin */}
          <div className="flex items-center gap-2 shrink-0">
            {/* Sky Preset */}
            <div className="flex items-center bg-slate-900 p-0.5 rounded-xl border border-slate-800">
              <button
                type="button"
                onClick={() => onChangeTime('day')}
                className={`p-1.5 rounded-lg text-xs transition-colors cursor-pointer ${
                  oceanTime === 'day' ? 'bg-sky-500 text-slate-950' : 'text-slate-400 hover:text-white'
                }`}
                title="Daylight"
              >
                <Sun className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onChangeTime('golden')}
                className={`p-1.5 rounded-lg text-xs transition-colors cursor-pointer ${
                  oceanTime === 'golden' ? 'bg-amber-500 text-slate-950' : 'text-slate-400 hover:text-white'
                }`}
                title="Golden Hour"
              >
                <Sunrise className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onChangeTime('night')}
                className={`p-1.5 rounded-lg text-xs transition-colors cursor-pointer ${
                  oceanTime === 'night' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
                title="Nightfall"
              >
                <Moon className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Music Play/Mute + Track Picker */}
            <div className="flex items-center bg-slate-900 rounded-xl border border-slate-800 overflow-hidden">
              <button
                type="button"
                onClick={toggleSound}
                className={`px-2.5 py-1.5 text-xs flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                  audioState.isPlaying
                    ? 'bg-teal-500/20 text-teal-300'
                    : 'text-slate-400 hover:text-white'
                }`}
                title={audioState.isPlaying ? 'Mute music' : 'Play sea music'}
              >
                {audioState.isPlaying ? (
                  <Volume2 className="w-3.5 h-3.5" />
                ) : (
                  <VolumeX className="w-3.5 h-3.5" />
                )}
                <span className="hidden sm:inline font-medium">
                  {language === 'id' ? currentTrackMeta.labelId : currentTrackMeta.labelEn}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setAudioMenuOpen((prev) => !prev)}
                className={`px-2 py-1.5 border-l border-slate-800 text-xs transition-colors cursor-pointer ${
                  audioMenuOpen
                    ? 'bg-amber-500/20 text-amber-300'
                    : 'text-slate-400 hover:text-white'
                }`}
                title="Select soundtrack"
                aria-label="Select soundtrack"
              >
                <Music className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Admin Dashboard Switcher */}
            <button
              type="button"
              onClick={onOpenAdmin}
              className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white text-xs font-medium rounded-xl border border-slate-800 flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
              title="Admin Dashboard"
            >
              <ShieldAlert className="w-3.5 h-3.5 text-amber-400" />
              <span className="hidden sm:inline">{t.actions.admin}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
