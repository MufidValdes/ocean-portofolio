/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useState } from 'react';
import { OceanScene } from './components/3d/OceanScene';
import { AdminLayout } from './components/admin/AdminLayout';
import { LiveTranslatorModal } from './components/assistant/LiveTranslatorModal';
import { PortfolioAssistant } from './components/assistant/PortfolioAssistant';
import { ClassicPortfolio } from './components/classic/ClassicPortfolio';
import { ErrorBoundary } from './components/ErrorBoundary';
import { CompassDock } from './components/hud/CompassDock';
import { ControlsOverlay } from './components/hud/ControlsOverlay';
import { GalleryPanel } from './components/panels/GalleryPanel';
import { IslandModalContainer } from './components/panels/IslandModalContainer';
import { LibraryPanel } from './components/panels/LibraryPanel';
import { SignalPanel } from './components/panels/SignalPanel';
import { StudioPanel } from './components/panels/StudioPanel';
import { PdfExportPage } from './components/pdf/PdfExportPage';
import { ClassicSectionId } from './config/i18n';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ContentProvider, useContent } from './context/ContentContext';
import { PreferencesProvider, usePreferences } from './context/PreferencesContext';
import { IslandId } from './types/content';

function MainApp() {
  const { isAdmin } = useAuth();
  const { settings, saveSettings } = useContent();
  const { viewMode } = usePreferences();

  const [routeMode, setRouteMode] = useState<'portfolio' | 'admin' | 'pdf'>('portfolio');
  const [liveTranslateOpen, setLiveTranslateOpen] = useState(false);

  // 3D Ocean Scene states
  const [activeIsland, setActiveIsland] = useState<IslandId | null>(null);
  const [targetIsland, setTargetIsland] = useState<IslandId | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [speedKnots, setSpeedKnots] = useState(0);
  const [compassDeg, setCompassDeg] = useState(0);
  const [localOceanTime, setLocalOceanTime] = useState<'day' | 'golden' | 'night'>(
    settings.oceanTime || 'day'
  );

  // Sync sky preset when Firestore default updates
  useEffect(() => {
    if (settings.oceanTime) {
      setLocalOceanTime(settings.oceanTime);
    }
  }, [settings.oceanTime]);

  // Sync hash routing e.g. #admin or #pdf
  useEffect(() => {
    const handleHash = () => {
      if (window.location.hash === '#admin') {
        setRouteMode('admin');
      } else if (window.location.hash === '#pdf') {
        setRouteMode('pdf');
      } else {
        setRouteMode('portfolio');
      }
    };
    handleHash();
    window.addEventListener('hashchange', handleHash);
    return () => window.removeEventListener('hashchange', handleHash);
  }, []);

  const handleSelectIsland = useCallback(
    (id: IslandId) => {
      if (activeIsland === id) {
        setIsModalOpen(true);
        return;
      }
      setActiveIsland(null);
      setTargetIsland(id);
      setIsModalOpen(false);
    },
    [activeIsland]
  );

  const handleDock = useCallback((id: IslandId) => {
    setActiveIsland(id);
    setTargetIsland(null);
    setIsModalOpen(true);
  }, []);

  const handleUndock = useCallback(() => {
    setActiveIsland(null);
    setIsModalOpen(false);
  }, []);

  const handleClearTarget = useCallback(() => {
    setTargetIsland(null);
  }, []);

  const handleChangeTime = useCallback(
    (time: 'day' | 'golden' | 'night') => {
      setLocalOceanTime(time);
      if (isAdmin) {
        saveSettings({ oceanTime: time }).catch((err) => {
          console.warn('Could not persist default oceanTime:', err);
        });
      }
    },
    [isAdmin, saveSettings]
  );

  const handleScrollToSection = useCallback((sectionId: ClassicSectionId) => {
    const el = document.getElementById(`section-${sectionId}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, []);

  const openAdmin = useCallback(() => {
    window.location.hash = '#admin';
    setRouteMode('admin');
  }, []);

  const openPdfPage = useCallback(() => {
    window.location.hash = '#pdf';
    setRouteMode('pdf');
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  if (routeMode === 'admin') {
    return (
      <AdminLayout
        onBackToWorld={() => {
          window.location.hash = '';
          setRouteMode('portfolio');
        }}
      />
    );
  }

  if (routeMode === 'pdf') {
    return (
      <PdfExportPage
        onBack={() => {
          window.location.hash = '';
          setRouteMode('portfolio');
        }}
      />
    );
  }

  return (
    <>
      {viewMode === 'classic' ? (
        <ClassicPortfolio
          onOpenAdmin={openAdmin}
          onOpenLiveTranslate={() => setLiveTranslateOpen(true)}
          onOpenPdfPage={openPdfPage}
        />
      ) : (
        <div className="relative w-screen h-screen overflow-hidden bg-slate-950 font-sans select-none">
          {/* 3D WebGL Ocean Canvas */}
          <OceanScene
            oceanTime={localOceanTime}
            activeIsland={activeIsland}
            onDock={handleDock}
            onUndock={handleUndock}
            targetIsland={targetIsland}
            onClearTarget={handleClearTarget}
            onSpeedChange={setSpeedKnots}
            onCompassChange={setCompassDeg}
          />

          {/* Top-Left HUD Controls Guidance */}
          <ControlsOverlay
            activeIsland={activeIsland}
            onExploreActive={() => setIsModalOpen(true)}
          />

          {/* Floating Bottom Navigation Dock */}
          <CompassDock
            activeIsland={activeIsland}
            targetIsland={targetIsland}
            onSelectIsland={handleSelectIsland}
            oceanTime={localOceanTime}
            onChangeTime={handleChangeTime}
            speedKnots={speedKnots}
            compassDeg={compassDeg}
            onOpenAdmin={openAdmin}
          />

          {/* Island Content Slide-Over Drawer */}
          {isModalOpen && activeIsland && (
            <IslandModalContainer
              islandId={activeIsland}
              onClose={() => setIsModalOpen(false)}
            >
              {activeIsland === 'studio' && <StudioPanel onOpenPdfPage={openPdfPage} />}
              {activeIsland === 'gallery' && <GalleryPanel />}
              {activeIsland === 'library' && <LibraryPanel />}
              {activeIsland === 'signal' && <SignalPanel />}
            </IslandModalContainer>
          )}
        </div>
      )}

      {/* Always-available Bilingual AI Portfolio Assistant */}
      <PortfolioAssistant
        onSailToIsland={handleSelectIsland}
        onScrollToSection={handleScrollToSection}
        onOpenLiveTranslate={() => setLiveTranslateOpen(true)}
      />

      {/* Always-available Real-Time Speech-to-Speech Live Translator */}
      <LiveTranslatorModal
        isOpen={liveTranslateOpen}
        onClose={() => setLiveTranslateOpen(false)}
      />
    </>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <ContentProvider>
          <PreferencesProvider>
            <MainApp />
          </PreferencesProvider>
        </ContentProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
}
