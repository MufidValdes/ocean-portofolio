/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowDownRight,
  Compass,
  Languages,
  Loader2,
  MessageSquareText,
  Navigation,
  RotateCcw,
  Send,
  X,
} from 'lucide-react';
import { ClassicSectionId, TRANSLATIONS } from '../../config/i18n';
import { ISLANDS } from '../../config/islands';
import { useContent } from '../../context/ContentContext';
import { usePreferences } from '../../context/PreferencesContext';
import { IslandId } from '../../types/content';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  suggestedIslands?: IslandId[];
  suggestedSections?: ClassicSectionId[];
  followUps?: string[];
}

interface PortfolioAssistantProps {
  onSailToIsland: (id: IslandId) => void;
  onScrollToSection: (id: ClassicSectionId) => void;
  onOpenLiveTranslate: () => void;
}

export const PortfolioAssistant: React.FC<PortfolioAssistantProps> = ({
  onSailToIsland,
  onScrollToSection,
  onOpenLiveTranslate,
}) => {
  const {
    settings,
    about,
    technologies,
    education,
    certificates,
    projects,
    articles,
  } = useContent();
  const { language, viewMode } = usePreferences();
  const t = TRANSLATIONS[language];

  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorText, setErrorText] = useState<string | null>(null);
  const [lastFailedPrompt, setLastFailedPrompt] = useState<string | null>(null);

  const scrollEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Live published portfolio snapshot (strictly excluding unpublished drafts and admin messages)
  const portfolioContext = useMemo(() => {
    return {
      siteTitle: settings.siteTitle,
      ownerName: settings.ownerName,
      tagline: settings.tagline,
      about: {
        fullName: about.fullName,
        headline: about.headline,
        bio: about.bio,
        cvUrl: about.cvUrl,
        clients: about.clients,
        processSteps: about.processSteps,
        socialLinks: about.socialLinks,
      },
      technologies: technologies
        .filter((item) => item.isPublished)
        .sort((a, b) => a.order - b.order)
        .map((item) => ({
          name: item.name,
          category: item.category,
          level: item.level,
          summary: item.summary,
        })),
      education: education
        .filter((item) => item.isPublished)
        .sort((a, b) => a.order - b.order)
        .map((item) => ({
          institution: item.institution,
          degree: item.degree,
          fieldOfStudy: item.fieldOfStudy,
          startYear: item.startYear,
          endYear: item.endYear,
          location: item.location,
          highlights: item.highlights,
        })),
      certificates: certificates
        .filter((item) => item.isPublished)
        .sort((a, b) => a.order - b.order)
        .map((item) => ({
          title: item.title,
          issuer: item.issuer,
          issueDate: item.issueDate,
          credentialId: item.credentialId,
          category: item.category,
        })),
      projects: projects
        .filter((p) => p.isPublished)
        .sort((a, b) => a.order - b.order)
        .map((p) => ({
          title: p.title,
          category: p.category,
          year: p.year,
          client: p.client,
          summary: p.summary,
          description: p.description,
        })),
      articles: articles
        .filter((a) => a.isPublished)
        .map((a) => ({
          title: a.title,
          summary: a.summary,
          content: a.content,
          tags: a.tags,
          readTimeMinutes: a.readTimeMinutes,
          publishedAt: a.publishedAt,
        })),
    };
  }, [settings, about, technologies, education, certificates, projects, articles]);

  useEffect(() => {
    if (isOpen) {
      scrollEndRef.current?.scrollIntoView({ behavior: 'smooth' });
      const timer = window.setTimeout(() => {
        inputRef.current?.focus();
      }, 150);
      return () => window.clearTimeout(timer);
    }
  }, [isOpen, messages.length]);

  const sendQuery = async (promptText: string, appendUserMessage = true) => {
    const trimmed = promptText.trim();
    if (!trimmed || isLoading) return;

    setErrorText(null);
    setLastFailedPrompt(null);

    const historyPayload = messages.slice(-8).map((m) => ({
      role: m.role,
      text: m.text,
    }));

    if (appendUserMessage) {
      const userMsg: ChatMessage = {
        id: `user-${Date.now()}`,
        role: 'user',
        text: trimmed,
      };
      setMessages((prev) => [...prev, userMsg]);
      setInput('');
    }

    setIsLoading(true);
    try {
      const res = await fetch('/api/assistant/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          history: historyPayload,
          uiLanguage: language,
          viewMode,
          portfolioContext,
        }),
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        const msg =
          typeof data?.error === 'string' && data.error
            ? data.error
            : `Request failed (${res.status})`;
        throw new Error(msg);
      }

      const assistantMsg: ChatMessage = {
        id: `assistant-${Date.now()}`,
        role: 'assistant',
        text: data.reply || 'Saya siap membantu menjelaskan isi portofolio ini.',
        suggestedIslands: Array.isArray(data.suggestedIslands)
          ? (data.suggestedIslands as IslandId[])
          : [],
        suggestedSections: Array.isArray(data.suggestedSections)
          ? (data.suggestedSections as ClassicSectionId[])
          : [],
        followUps: Array.isArray(data.followUps) ? data.followUps : [],
      };

      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Unable to reach the portfolio assistant right now.';
      setErrorText(msg);
      setLastFailedPrompt(trimmed);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendQuery(input, true);
  };

  const handleSailShortcut = (islandId: IslandId) => {
    onSailToIsland(islandId);
    if (window.innerWidth < 768) {
      setIsOpen(false);
    }
  };

  const handleSectionShortcut = (sectionId: ClassicSectionId) => {
    onScrollToSection(sectionId);
    if (window.innerWidth < 768) {
      setIsOpen(false);
    }
  };

  const handleResetChat = () => {
    setMessages([]);
    setErrorText(null);
    setLastFailedPrompt(null);
  };

  const isClassic = viewMode === 'classic';

  return (
    <>
      {/* Trigger button positioned cleanly for Classic (bottom-right) vs Ocean (top-right) */}
      <div
        className={`fixed right-4 z-30 pointer-events-auto ${
          isClassic ? 'bottom-5' : 'top-4'
        }`}
      >
        <button
          type="button"
          onClick={() => setIsOpen((prev) => !prev)}
          aria-expanded={isOpen}
          aria-label={t.assistant.title}
          className={`px-4 py-2.5 rounded-2xl border shadow-xl backdrop-blur-md text-xs font-semibold flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap shrink-0 ${
            isOpen
              ? 'bg-teal-600 text-white border-teal-500 shadow-teal-500/20'
              : 'bg-white/95 dark:bg-slate-950/88 text-slate-900 dark:text-white border-slate-200 dark:border-slate-800 hover:border-teal-500/60'
          }`}
        >
          <MessageSquareText
            className={`w-4 h-4 ${isOpen ? 'text-white' : 'text-teal-600 dark:text-teal-400'}`}
          />
          <span>{isOpen ? t.actions.closeGuide : t.actions.askAi}</span>
        </button>
      </div>

      {/* Floating Slide-Over Assistant Drawer */}
      <AnimatePresence>
        {isOpen && (
          <motion.aside
            initial={{ opacity: 0, y: 16, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.98 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            aria-label={t.assistant.title}
            className={`fixed right-4 z-40 w-[calc(100vw-2rem)] sm:w-[410px] bg-white/95 dark:bg-slate-950/95 backdrop-blur-xl border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 rounded-3xl shadow-2xl flex flex-col overflow-hidden pointer-events-auto ${
              isClassic
                ? 'bottom-20 top-20 sm:top-auto sm:h-[560px] sm:max-h-[calc(100vh-7rem)]'
                : 'top-16 bottom-24'
            }`}
          >
            {/* Header */}
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 shrink-0 bg-slate-50/80 dark:bg-slate-900/60">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-teal-500/15 border border-teal-500/30 text-teal-600 dark:text-teal-300 flex items-center justify-center shrink-0">
                  <Compass className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <h2 className="font-serif text-base font-bold text-slate-900 dark:text-white truncate">
                    {t.assistant.title}
                  </h2>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                    ID / EN · {about.fullName || settings.ownerName}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                {isClassic && (
                  <button
                    type="button"
                    onClick={onOpenLiveTranslate}
                    className="p-2 text-slate-500 dark:text-slate-400 hover:text-teal-600 dark:hover:text-teal-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 rounded-xl transition-colors cursor-pointer"
                    title={t.actions.liveTranslate}
                    aria-label={t.actions.liveTranslate}
                  >
                    <Languages className="w-4 h-4" />
                  </button>
                )}
                {messages.length > 0 && (
                  <button
                    type="button"
                    onClick={handleResetChat}
                    className="p-2 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-slate-800 rounded-xl transition-colors cursor-pointer"
                    title="Reset"
                    aria-label="Reset conversation"
                  >
                    <RotateCcw className="w-4 h-4" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="p-2 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-slate-800 rounded-xl transition-colors cursor-pointer"
                  title="Close"
                  aria-label="Close assistant"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Conversation Body */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
              {messages.length === 0 ? (
                <div className="space-y-5 py-2">
                  <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 space-y-2">
                    <div className="text-xs font-mono text-teal-600 dark:text-teal-400 font-semibold">
                      {t.assistant.welcomeTitle}
                    </div>
                    <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                      {t.assistant.welcomeBody}
                    </p>
                  </div>

                  <div className="space-y-2">
                    <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400 px-1">
                      {t.assistant.suggestedTitle}
                    </div>
                    <div className="flex flex-col gap-2">
                      {t.assistant.starters.map((q) => (
                        <button
                          key={q}
                          type="button"
                          onClick={() => sendQuery(q, true)}
                          className="text-left px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900/60 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800 hover:border-teal-500/40 text-xs text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
                        >
                          {q}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                messages.map((msg, idx) => {
                  const isLastAssistant =
                    msg.role === 'assistant' && idx === messages.length - 1;

                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col gap-2 ${
                        msg.role === 'user' ? 'items-end' : 'items-start'
                      }`}
                    >
                      <div
                        className={`max-w-[90%] rounded-2xl px-4 py-3 text-xs sm:text-[13px] leading-relaxed whitespace-pre-line ${
                          msg.role === 'user'
                            ? 'bg-teal-600 text-white font-medium'
                            : 'bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100'
                        }`}
                      >
                        {msg.text}
                      </div>

                      {/* Navigation Shortcuts (Section jump in Classic, Sail-to-Island in 3D Ocean) */}
                      {msg.role === 'assistant' && isClassic && msg.suggestedSections && msg.suggestedSections.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 max-w-[92%]">
                          {msg.suggestedSections.map((secId) => (
                            <button
                              key={secId}
                              type="button"
                              onClick={() => handleSectionShortcut(secId)}
                              className="px-3 py-1.5 rounded-xl bg-teal-500/10 hover:bg-teal-500/20 border border-teal-500/35 text-teal-700 dark:text-teal-300 text-[11px] font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                            >
                              <ArrowDownRight className="w-3 h-3" />
                              <span>
                                {t.assistant.jumpPrefix} {t.nav[secId]}
                              </span>
                            </button>
                          ))}
                        </div>
                      )}

                      {msg.role === 'assistant' && !isClassic && msg.suggestedIslands && msg.suggestedIslands.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 max-w-[92%]">
                          {msg.suggestedIslands.map((islandId) => {
                            const island = ISLANDS[islandId];
                            if (!island) return null;
                            return (
                              <button
                                key={islandId}
                                type="button"
                                onClick={() => handleSailShortcut(islandId)}
                                className="px-3 py-1.5 rounded-xl bg-teal-500/15 hover:bg-teal-500/25 border border-teal-500/35 text-teal-700 dark:text-teal-300 text-[11px] font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                              >
                                <Navigation className="w-3 h-3 rotate-45" />
                                <span>
                                  {t.assistant.sailPrefix} {island.name}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      )}

                      {/* Follow-up Prompts on Latest Assistant Reply */}
                      {isLastAssistant &&
                        !isLoading &&
                        msg.followUps &&
                        msg.followUps.length > 0 && (
                          <div className="flex flex-col gap-1.5 w-full pt-1">
                            {msg.followUps.map((fq) => (
                              <button
                                key={fq}
                                type="button"
                                onClick={() => sendQuery(fq, true)}
                                className="text-left px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900/60 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800 text-[11px] text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
                              >
                                {fq}
                              </button>
                            ))}
                          </div>
                        )}
                    </div>
                  );
                })
              )}

              {/* Loading Indicator */}
              {isLoading && (
                <div className="flex items-start">
                  <div className="px-4 py-3 rounded-2xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300 flex items-center gap-2">
                    <Loader2 className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400 animate-spin" />
                    <span>{t.assistant.thinking}</span>
                  </div>
                </div>
              )}

              {/* Error Banner with Retry */}
              {errorText && (
                <div className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-900/80 text-xs text-rose-700 dark:text-rose-200 space-y-2">
                  <p className="leading-relaxed">{errorText}</p>
                  {lastFailedPrompt && (
                    <button
                      type="button"
                      onClick={() => sendQuery(lastFailedPrompt, false)}
                      className="px-3 py-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/40 text-rose-800 dark:text-rose-100 text-[11px] font-semibold transition-colors cursor-pointer"
                    >
                      {t.assistant.retry}
                    </button>
                  )}
                </div>
              )}

              <div ref={scrollEndRef} />
            </div>

            {/* Composer Input */}
            <form
              onSubmit={handleSubmit}
              className="p-3.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/60 flex items-center gap-2 shrink-0"
            >
              <input
                ref={inputRef}
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={t.assistant.placeholder}
                maxLength={2000}
                disabled={isLoading}
                className="flex-1 min-w-0 px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-800 text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 text-xs focus:outline-none focus:ring-2 focus:ring-teal-500/50 disabled:opacity-60"
              />
              <button
                type="submit"
                disabled={isLoading || !input.trim()}
                aria-label={t.assistant.askBtn}
                className="px-3.5 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-500 text-white font-semibold text-xs flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed shrink-0 whitespace-nowrap"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{t.assistant.askBtn}</span>
              </button>
            </form>
          </motion.aside>
        )}
      </AnimatePresence>
    </>
  );
};
