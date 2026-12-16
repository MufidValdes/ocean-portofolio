/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  Award,
  BookOpen,
  Compass,
  Cpu,
  FolderKanban,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Monitor,
  Moon,
  Radio,
  Settings,
  Shield,
  Sun,
  User,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useContent } from '../../context/ContentContext';
import { usePreferences } from '../../context/PreferencesContext';
import { AboutView } from './AboutView';
import { AdminLogin } from './AdminLogin';
import { ArticlesView } from './ArticlesView';
import { CertificatesView } from './CertificatesView';
import { EducationView } from './EducationView';
import { MessagesView } from './MessagesView';
import { OverviewView } from './OverviewView';
import { ProjectsView } from './ProjectsView';
import { SettingsView } from './SettingsView';
import { TechnologiesView } from './TechnologiesView';

interface AdminLayoutProps {
  onBackToWorld: () => void;
}

export type AdminTab =
  | 'overview'
  | 'about'
  | 'technologies'
  | 'education'
  | 'projects'
  | 'certificates'
  | 'articles'
  | 'messages'
  | 'settings';

export const AdminLayout: React.FC<AdminLayoutProps> = ({ onBackToWorld }) => {
  const { user, isAdmin, loading, signOut } = useAuth();
  const { messages, settings } = useContent();
  const { themeMode, cycleTheme } = usePreferences();
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');

  const unreadCount = messages.filter((m) => !m.isRead).length;

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center font-mono text-xs">
        Loading admin authorization...
      </div>
    );
  }

  if (!user || !isAdmin) {
    return <AdminLogin onBackToWorld={onBackToWorld} />;
  }

  const navBtn = (
    tab: AdminTab,
    label: string,
    icon: React.ReactNode,
    badge?: number
  ) => (
    <button
      key={tab}
      type="button"
      onClick={() => setActiveTab(tab)}
      className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-medium transition-colors cursor-pointer ${
        activeTab === tab
          ? 'bg-teal-500/10 text-teal-600 dark:text-teal-400 font-bold border border-teal-500/30'
          : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
      }`}
    >
      <div className="flex items-center gap-3">
        {icon}
        <span>{label}</span>
      </div>
      {badge !== undefined && badge > 0 && (
        <span className="text-[10px] font-mono px-1.5 py-0.5 rounded-full bg-rose-500 text-white font-bold tabular-nums">
          {badge}
        </span>
      )}
    </button>
  );

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col sm:flex-row">
      {/* Sidebar Navigation */}
      <aside className="w-full sm:w-64 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 p-5 flex flex-col justify-between shrink-0">
        <div className="space-y-6">
          {/* Brand Wordmark */}
          <div className="flex items-center gap-2.5 pb-4 border-b border-slate-100 dark:border-slate-800">
            <div className="w-9 h-9 rounded-xl bg-teal-500/10 text-teal-600 dark:text-teal-400 border border-teal-500/20 flex items-center justify-center">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <div className="font-serif font-bold text-sm text-slate-900 dark:text-white leading-tight">
                {settings.siteTitle || 'Ocean Portfolio'}
              </div>
              <div className="text-[10px] font-mono uppercase text-slate-400">
                Admin Helm
              </div>
            </div>
          </div>

          {/* Navigation Links */}
          <nav className="space-y-1">
            {navBtn('overview', 'Overview', <LayoutDashboard className="w-4 h-4" />)}
            {navBtn('about', 'Tentang / About', <User className="w-4 h-4" />)}
            {navBtn('technologies', 'Teknologi / Tech', <Cpu className="w-4 h-4" />)}
            {navBtn('education', 'Pendidikan / Edu', <GraduationCap className="w-4 h-4" />)}
            {navBtn('projects', 'Proyek / Projects', <FolderKanban className="w-4 h-4" />)}
            {navBtn('certificates', 'Sertifikat / Certs', <Award className="w-4 h-4" />)}
            {navBtn('articles', 'Journal / Library', <BookOpen className="w-4 h-4" />)}
            {navBtn('messages', 'Messages / Kontak', <Radio className="w-4 h-4" />, unreadCount)}
            {navBtn('settings', 'Settings', <Settings className="w-4 h-4" />)}
          </nav>
        </div>

        {/* Footer actions */}
        <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-2">
          <button
            type="button"
            onClick={cycleTheme}
            className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors cursor-pointer"
          >
            {themeMode === 'system' ? (
              <Monitor className="w-4 h-4 text-teal-500" />
            ) : themeMode === 'light' ? (
              <Sun className="w-4 h-4 text-amber-500" />
            ) : (
              <Moon className="w-4 h-4 text-indigo-400" />
            )}
            <span>Theme: {themeMode}</span>
          </button>

          <button
            type="button"
            onClick={onBackToWorld}
            className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors cursor-pointer"
          >
            <Compass className="w-4 h-4 text-teal-500" />
            <span>Return to Portfolio</span>
          </button>

          <button
            type="button"
            onClick={signOut}
            className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-xl transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>

          <div className="px-3 pt-2 text-[10px] text-slate-400 font-mono truncate">
            {user.email}
          </div>
        </div>
      </aside>

      {/* Main Admin Workspace */}
      <main className="flex-1 p-6 sm:p-10 max-w-6xl overflow-y-auto">
        {activeTab === 'overview' && (
          <OverviewView
            onNavigateTab={setActiveTab}
            onNewProject={() => setActiveTab('projects')}
            onNewArticle={() => setActiveTab('articles')}
          />
        )}
        {activeTab === 'about' && <AboutView />}
        {activeTab === 'technologies' && <TechnologiesView />}
        {activeTab === 'education' && <EducationView />}
        {activeTab === 'projects' && <ProjectsView />}
        {activeTab === 'certificates' && <CertificatesView />}
        {activeTab === 'articles' && <ArticlesView />}
        {activeTab === 'messages' && <MessagesView />}
        {activeTab === 'settings' && <SettingsView />}
      </main>
    </div>
  );
};
