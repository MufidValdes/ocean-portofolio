/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowUpRight,
  Award,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Compass,
  FileDown,
  Github,
  Globe,
  GraduationCap,
  Instagram,
  Languages,
  Linkedin,
  Mail,
  Menu,
  Monitor,
  Moon,
  Send,
  Shield,
  Sun,
  X,
} from 'lucide-react';
import { ClassicSectionId, TRANSLATIONS } from '../../config/i18n';
import { useContent } from '../../context/ContentContext';
import { usePreferences } from '../../context/PreferencesContext';
import { ProjectItem } from '../../types/content';
import { ResilientImage } from '../ui/ResilientImage';

interface ClassicPortfolioProps {
  onOpenAdmin: () => void;
  onOpenLiveTranslate: () => void;
  onOpenPdfPage: () => void;
}

const SECTION_ORDER: ClassicSectionId[] = [
  'tentang',
  'teknologi',
  'pendidikan',
  'proyek',
  'sertifikat',
  'kontak',
];

export const ClassicPortfolio: React.FC<ClassicPortfolioProps> = ({
  onOpenAdmin,
  onOpenLiveTranslate,
  onOpenPdfPage,
}) => {
  const {
    settings,
    about,
    technologies,
    education,
    certificates,
    projects,
    sendMessage,
  } = useContent();

  const {
    language,
    toggleLanguage,
    themeMode,
    cycleTheme,
    setViewMode,
  } = usePreferences();

  const t = TRANSLATIONS[language];

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL_CATEGORIES');
  const [activeProject, setActiveProject] = useState<ProjectItem | null>(null);

  // View More expansion states across sections
  const [bioExpanded, setBioExpanded] = useState(false);
  const [showAllTech, setShowAllTech] = useState(false);
  const [showAllEducation, setShowAllEducation] = useState(false);
  const [showAllProjects, setShowAllProjects] = useState(false);
  const [showAllCertificates, setShowAllCertificates] = useState(false);

  // Contact form state
  const [form, setForm] = useState({ name: '', email: '', message: '' });
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const portraitSrc =
    about.avatarUrl &&
    !about.avatarUrl.includes('photo-1534528741775-53994a69daeb')
      ? about.avatarUrl
      : '/assets/aistudio/profile_me_25d95796.png';

  const bioParagraphs = useMemo(
    () =>
      (about.bio || '')
        .split('\n\n')
        .map((p) => p.trim())
        .filter(Boolean),
    [about.bio]
  );

  const visibleBioParagraphs = useMemo(() => {
    if (bioExpanded || bioParagraphs.length <= 1) return bioParagraphs;
    return bioParagraphs.slice(0, 1);
  }, [bioExpanded, bioParagraphs]);

  const publishedTech = useMemo(
    () =>
      technologies
        .filter((item) => item.isPublished)
        .sort((a, b) => (a.order ?? 99) - (b.order ?? 99)),
    [technologies]
  );

  const techByCategory = useMemo(() => {
    const groups = new Map<string, typeof publishedTech>();
    for (const item of publishedTech) {
      const cat = item.category || 'General';
      if (!groups.has(cat)) groups.set(cat, []);
      groups.get(cat)!.push(item);
    }
    return Array.from(groups.entries());
  }, [publishedTech]);

  const visibleTechGroups = useMemo(() => {
    if (showAllTech || techByCategory.length <= 2) return techByCategory;
    return techByCategory.slice(0, 2);
  }, [showAllTech, techByCategory]);

  const publishedEducation = useMemo(
    () =>
      education
        .filter((item) => item.isPublished)
        .sort((a, b) => (a.order ?? 99) - (b.order ?? 99)),
    [education]
  );

  const visibleEducation = useMemo(() => {
    if (showAllEducation || publishedEducation.length <= 2) return publishedEducation;
    return publishedEducation.slice(0, 2);
  }, [showAllEducation, publishedEducation]);

  const publishedProjects = useMemo(
    () =>
      projects
        .filter((item) => item.isPublished)
        .sort((a, b) => (a.order ?? 99) - (b.order ?? 99)),
    [projects]
  );

  const projectCategories = useMemo(() => {
    const set = new Set<string>();
    publishedProjects.forEach((p) => {
      if (p.category) set.add(p.category);
    });
    return Array.from(set);
  }, [publishedProjects]);

  const filteredProjects = useMemo(() => {
    if (selectedCategory === 'ALL_CATEGORIES') return publishedProjects;
    return publishedProjects.filter((p) => p.category === selectedCategory);
  }, [publishedProjects, selectedCategory]);

  const visibleProjects = useMemo(() => {
    if (showAllProjects || filteredProjects.length <= 3) return filteredProjects;
    return filteredProjects.slice(0, 3);
  }, [showAllProjects, filteredProjects]);

  const publishedCertificates = useMemo(
    () =>
      certificates
        .filter((item) => item.isPublished)
        .sort((a, b) => (a.order ?? 99) - (b.order ?? 99)),
    [certificates]
  );

  const visibleCertificates = useMemo(() => {
    if (showAllCertificates || publishedCertificates.length <= 2) {
      return publishedCertificates;
    }
    return publishedCertificates.slice(0, 2);
  }, [showAllCertificates, publishedCertificates]);

  const scrollToSection = (sectionId: ClassicSectionId) => {
    setMobileMenuOpen(false);
    const el = document.getElementById(`section-${sectionId}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleSubmitContact = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.email.trim() || !form.message.trim()) {
      setFormError(t.sections.kontakMissing);
      return;
    }
    setSubmitting(true);
    setFormError(null);
    try {
      await sendMessage({
        name: form.name,
        email: form.email,
        message: form.message,
      });
      setSubmitted(true);
      setForm({ name: '', email: '', message: '' });
    } catch (err: unknown) {
      setFormError(
        err instanceof Error
          ? err.message
          : 'Failed to deliver message. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const themeIcon =
    themeMode === 'system' ? (
      <Monitor className="w-3.5 h-3.5" />
    ) : themeMode === 'light' ? (
      <Sun className="w-3.5 h-3.5" />
    ) : (
      <Moon className="w-3.5 h-3.5" />
    );

  const themeLabel =
    themeMode === 'system'
      ? t.actions.themeSystem
      : themeMode === 'light'
      ? t.actions.themeLight
      : t.actions.themeDark;

  return (
    <div className="min-h-screen bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors">
      {/* 3-Zone Sticky Editorial Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-slate-950/90 backdrop-blur-xl">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          {/* Left Zone: Wordmark */}
          <button
            type="button"
            onClick={() => scrollToSection('tentang')}
            className="flex items-center gap-2.5 text-left cursor-pointer shrink-0 whitespace-nowrap"
          >
            <div className="w-8 h-8 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-950 flex items-center justify-center font-serif font-bold text-sm">
              {(about.fullName || settings.ownerName || 'M').charAt(0)}
            </div>
            <div>
              <div className="font-serif font-bold text-sm text-slate-900 dark:text-white leading-none">
                {about.fullName || settings.ownerName}
              </div>
              <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400 mt-0.5">
                {settings.siteTitle}
              </div>
            </div>
          </button>

          {/* Center Zone: 6 Nav Links (Desktop) */}
          <nav
            aria-label="Primary Portfolio Navigation"
            className="hidden lg:flex items-center gap-1"
          >
            {SECTION_ORDER.map((secId) => (
              <button
                key={secId}
                type="button"
                onClick={() => scrollToSection(secId)}
                className="px-3 py-1.5 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-900 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                {t.nav[secId]}
              </button>
            ))}
          </nav>

          {/* Right Zone: Utility Actions */}
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={toggleLanguage}
              className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-xs font-mono font-semibold text-slate-700 dark:text-slate-200 hover:border-teal-500/50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              title="Switch Language (ID / EN)"
            >
              {language.toUpperCase()}
            </button>

            <button
              type="button"
              onClick={cycleTheme}
              className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-teal-500/50 transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
              title={`Theme: ${themeLabel}`}
            >
              {themeIcon}
              <span className="hidden xl:inline">{themeLabel}</span>
            </button>

            <button
              type="button"
              onClick={onOpenLiveTranslate}
              className="hidden sm:flex px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-teal-500/50 transition-colors items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Languages className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
              <span className="hidden md:inline">{t.actions.liveTranslate}</span>
            </button>

            <button
              type="button"
              onClick={onOpenPdfPage}
              className="px-3 py-1.5 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-950 hover:bg-slate-800 dark:hover:bg-slate-200 text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            >
              <FileDown className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{t.actions.generatePdf}</span>
            </button>

            <button
              type="button"
              onClick={() => setViewMode('ocean')}
              className="px-3 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-500 text-white text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Compass className="w-3.5 h-3.5" />
              <span className="hidden md:inline">{t.actions.oceanMode}</span>
            </button>

            <button
              type="button"
              onClick={onOpenAdmin}
              className="hidden sm:flex p-1.5 rounded-lg border border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer shrink-0"
              title={t.actions.admin}
              aria-label={t.actions.admin}
            >
              <Shield className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="lg:hidden p-1.5 rounded-lg border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 cursor-pointer shrink-0"
              aria-label="Toggle Menu"
            >
              {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Mobile Nav Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 px-4 py-3 space-y-2">
            <div className="grid grid-cols-2 gap-1.5">
              {SECTION_ORDER.map((secId) => (
                <button
                  key={secId}
                  type="button"
                  onClick={() => scrollToSection(secId)}
                  className="px-3 py-2 rounded-lg text-left text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-900 cursor-pointer"
                >
                  {t.nav[secId]}
                </button>
              ))}
            </div>
            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenLiveTranslate();
                }}
                className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 text-xs font-medium flex items-center gap-1.5 cursor-pointer"
              >
                <Languages className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                <span>{t.actions.liveTranslate}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenAdmin();
                }}
                className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 text-xs font-medium flex items-center gap-1.5 cursor-pointer"
              >
                <Shield className="w-3.5 h-3.5 text-amber-500" />
                <span>{t.actions.admin}</span>
              </button>
            </div>
          </div>
        )}
      </header>

      {/* Main Content Container */}
      <main className="max-w-6xl mx-auto px-4 sm:px-6 divide-y divide-slate-200 dark:divide-slate-800">
        {/* 1. SECTION: TENTANG (ABOUT) */}
        <section id="section-tentang" className="py-14 sm:py-20 space-y-12 scroll-mt-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-7 space-y-6"
            >
              <div className="text-xs font-mono uppercase tracking-widest text-teal-600 dark:text-teal-400 font-semibold">
                {t.sections.tentangKicker}
              </div>
              <h1
                className="font-serif font-bold tracking-tight text-slate-950 dark:text-white leading-[1.12] text-balance"
                style={{ fontSize: 'clamp(2rem, 4vw, 3.35rem)' }}
              >
                {about.headline || settings.tagline}
              </h1>

              <div className="space-y-3">
                <div className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed space-y-4 whitespace-pre-line">
                  {visibleBioParagraphs.map((para, idx) => (
                    <motion.p
                      key={idx}
                      initial={idx > 0 ? { opacity: 0, y: 6 } : false}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.25 }}
                    >
                      {para}
                    </motion.p>
                  ))}
                </div>

                {bioParagraphs.length > 1 && (
                  <button
                    type="button"
                    onClick={() => setBioExpanded((prev) => !prev)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-600 dark:text-teal-400 hover:text-teal-700 dark:hover:text-teal-300 transition-colors cursor-pointer"
                  >
                    <span>
                      {bioExpanded ? t.actions.showLessBio : t.actions.readMoreBio}
                    </span>
                    {bioExpanded ? (
                      <ChevronUp className="w-3.5 h-3.5" />
                    ) : (
                      <ChevronDown className="w-3.5 h-3.5" />
                    )}
                  </button>
                )}
              </div>

              <div className="pt-2 flex items-center gap-3 flex-wrap">
                <button
                  type="button"
                  onClick={onOpenPdfPage}
                  className="px-5 py-3 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-950 hover:bg-slate-800 dark:hover:bg-slate-200 text-xs sm:text-sm font-semibold transition-colors flex items-center gap-2 cursor-pointer"
                >
                  <FileDown className="w-4 h-4" />
                  <span>{t.actions.generatePdf}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setViewMode('ocean')}
                  className="px-5 py-3 rounded-xl border border-teal-600/30 dark:border-teal-500/40 bg-teal-500/10 text-teal-700 dark:text-teal-300 hover:bg-teal-500/20 text-xs sm:text-sm font-semibold transition-colors flex items-center gap-2 cursor-pointer"
                >
                  <Compass className="w-4 h-4" />
                  <span>{t.actions.oceanMode}</span>
                </button>

                {about.socialLinks.email && (
                  <a
                    href={`mailto:${about.socialLinks.email}`}
                    className="px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-900 text-xs sm:text-sm font-medium transition-colors flex items-center gap-1.5"
                  >
                    <span>{t.sections.tentangEmailCta}</span>
                    <ArrowUpRight className="w-4 h-4" />
                  </a>
                )}
              </div>
            </motion.div>

            {/* Animated Owner Portrait Frame */}
            <motion.div
              initial={{ opacity: 0, y: 24, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.65, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-5 flex justify-center"
            >
              <div className="relative w-full max-w-[350px] group">
                {/* Ambient glowing gradient rim */}
                <motion.div
                  aria-hidden="true"
                  animate={{
                    opacity: [0.35, 0.6, 0.35],
                    scale: [0.98, 1.03, 0.98],
                  }}
                  transition={{
                    duration: 5.5,
                    repeat: Infinity,
                    ease: 'easeInOut',
                  }}
                  className="absolute -inset-3 rounded-[2rem] bg-gradient-to-tr from-teal-500/25 via-rose-500/15 to-amber-500/20 blur-xl pointer-events-none"
                />

                {/* Animated editorial corner brackets */}
                <div
                  aria-hidden="true"
                  className="absolute -top-2 -left-2 w-6 h-6 border-t-2 border-l-2 border-teal-500/70 rounded-tl-xl transition-transform duration-300 group-hover:-translate-x-1 group-hover:-translate-y-1 pointer-events-none"
                />
                <div
                  aria-hidden="true"
                  className="absolute -bottom-2 -right-2 w-6 h-6 border-b-2 border-r-2 border-teal-500/70 rounded-br-xl transition-transform duration-300 group-hover:translate-x-1 group-hover:translate-y-1 pointer-events-none"
                />

                {/* Floating + Hover Tilt Portrait Container */}
                <motion.div
                  animate={{ y: [0, -7, 0] }}
                  transition={{
                    duration: 6,
                    repeat: Infinity,
                    ease: 'easeInOut',
                  }}
                  whileHover={{ y: -4, scale: 1.015 }}
                  className="relative rounded-3xl overflow-hidden aspect-[3/4] bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl"
                >
                  <ResilientImage
                    src={portraitSrc}
                    alt={about.fullName}
                    className="w-full h-full object-cover object-top transition-transform duration-700 group-hover:scale-105"
                    fallbackTitle={about.fullName}
                    fallbackSubtitle={settings.tagline}
                  />

                  {/* Subtle diagonal light sweep on hover */}
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 -translate-x-full group-hover:translate-x-full transition-transform duration-1000 ease-out bg-gradient-to-r from-transparent via-white/20 to-transparent skew-x-[-20deg] pointer-events-none"
                  />

                  <div className="absolute inset-x-0 bottom-0 p-5 bg-gradient-to-t from-slate-950/90 via-slate-950/45 to-transparent">
                    <div className="font-serif text-lg font-bold text-white">
                      {about.fullName}
                    </div>
                    <div className="text-xs text-slate-200">{settings.tagline}</div>
                  </div>
                </motion.div>
              </div>
            </motion.div>
          </div>

          {/* Key Portfolio Metrics Strip */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.4 }}
            className="grid grid-cols-2 sm:grid-cols-4 gap-4 p-6 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800"
          >
            <div>
              <div className="font-serif text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tabular-nums">
                {publishedProjects.length}
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {t.metrics.projects}
              </div>
            </div>
            <div>
              <div className="font-serif text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tabular-nums">
                {publishedTech.length}
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {t.metrics.technologies}
              </div>
            </div>
            <div>
              <div className="font-serif text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tabular-nums">
                {publishedCertificates.length}
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {t.metrics.certificates}
              </div>
            </div>
            <div>
              <div className="font-serif text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tabular-nums">
                {about.clients?.length || 0}
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {t.metrics.clients}
              </div>
            </div>
          </motion.div>

          {/* Process Methodology */}
          {about.processSteps && about.processSteps.length > 0 && (
            <div className="space-y-5">
              <h2 className="font-serif text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                {t.sections.tentangProcessTitle}
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {about.processSteps.map((step, idx) => (
                  <div
                    key={step.id || idx}
                    className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 space-y-2"
                  >
                    <div className="font-mono text-xs font-bold text-teal-600 dark:text-teal-400 tabular-nums">
                      {String(step.stepNumber || idx + 1).padStart(2, '0')}.
                    </div>
                    <h3 className="font-semibold text-sm text-slate-900 dark:text-white">
                      {step.title}
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                      {step.description}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Selected Collaborators */}
          {about.clients && about.clients.length > 0 && (
            <div className="space-y-2.5">
              <div className="text-xs font-mono uppercase tracking-widest text-slate-500 dark:text-slate-400">
                {t.sections.tentangClientsTitle}
              </div>
              <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                {about.clients.join('  ·  ')}
              </p>
            </div>
          )}
        </section>

        {/* 2. SECTION: TEKNOLOGI (TECH STACK) */}
        <section id="section-teknologi" className="py-14 sm:py-20 space-y-8 scroll-mt-20">
          <div className="max-w-2xl space-y-2">
            <div className="text-xs font-mono uppercase tracking-widest text-teal-600 dark:text-teal-400 font-semibold">
              {t.sections.teknologiKicker}
            </div>
            <h2 className="font-serif text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
              {t.sections.teknologiTitle}
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              {t.sections.teknologiSubtitle}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {visibleTechGroups.map(([category, items]) => (
              <div
                key={category}
                className="p-6 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 space-y-4"
              >
                <h3 className="font-mono text-xs uppercase tracking-wider font-semibold text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800 pb-3">
                  {category}
                </h3>
                <div className="divide-y divide-slate-200/70 dark:divide-slate-800/80">
                  {items.map((tech) => (
                    <div key={tech.id} className="py-3 first:pt-0 last:pb-0 space-y-1">
                      <div className="flex items-baseline justify-between gap-3">
                        <span className="font-semibold text-sm text-slate-900 dark:text-white">
                          {tech.name}
                        </span>
                        <span className="font-mono text-[11px] text-teal-600 dark:text-teal-400 shrink-0">
                          {tech.level}
                        </span>
                      </div>
                      {tech.summary && (
                        <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                          {tech.summary}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>

          {techByCategory.length > 2 && (
            <div className="flex justify-center pt-2">
              <button
                type="button"
                onClick={() => setShowAllTech((prev) => !prev)}
                className="px-5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 hover:border-teal-500/50 text-xs font-semibold text-slate-800 dark:text-slate-200 transition-colors inline-flex items-center gap-2 cursor-pointer"
              >
                <span>
                  {showAllTech
                    ? t.actions.showLess
                    : `${t.actions.viewMore} (+${techByCategory.length - 2})`}
                </span>
                {showAllTech ? (
                  <ChevronUp className="w-3.5 h-3.5" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5" />
                )}
              </button>
            </div>
          )}
        </section>

        {/* 3. SECTION: PENDIDIKAN (EDUCATION) */}
        <section id="section-pendidikan" className="py-14 sm:py-20 space-y-8 scroll-mt-20">
          <div className="max-w-2xl space-y-2">
            <div className="text-xs font-mono uppercase tracking-widest text-teal-600 dark:text-teal-400 font-semibold">
              {t.sections.pendidikanKicker}
            </div>
            <h2 className="font-serif text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
              {t.sections.pendidikanTitle}
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              {t.sections.pendidikanSubtitle}
            </p>
          </div>

          <div className="space-y-4">
            {visibleEducation.map((edu) => (
              <div
                key={edu.id}
                className="p-6 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 grid grid-cols-1 md:grid-cols-12 gap-4 items-start"
              >
                <div className="md:col-span-3 space-y-1">
                  <div className="flex items-center gap-2 text-xs font-mono font-semibold text-teal-600 dark:text-teal-400 tabular-nums">
                    <GraduationCap className="w-4 h-4 shrink-0" />
                    <span>
                      {edu.startYear} — {edu.endYear}
                    </span>
                  </div>
                  {edu.location && (
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      {edu.location}
                    </div>
                  )}
                </div>

                <div className="md:col-span-9 space-y-1.5">
                  <h3 className="font-serif text-lg font-bold text-slate-900 dark:text-white">
                    {edu.institution}
                  </h3>
                  <div className="text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-300">
                    {edu.degree}
                    {edu.fieldOfStudy ? ` · ${edu.fieldOfStudy}` : ''}
                  </div>
                  {edu.highlights && (
                    <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed pt-1">
                      {edu.highlights}
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>

          {publishedEducation.length > 2 && (
            <div className="flex justify-center pt-2">
              <button
                type="button"
                onClick={() => setShowAllEducation((prev) => !prev)}
                className="px-5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 hover:border-teal-500/50 text-xs font-semibold text-slate-800 dark:text-slate-200 transition-colors inline-flex items-center gap-2 cursor-pointer"
              >
                <span>
                  {showAllEducation
                    ? t.actions.showLess
                    : `${t.actions.viewMore} (+${publishedEducation.length - 2})`}
                </span>
                {showAllEducation ? (
                  <ChevronUp className="w-3.5 h-3.5" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5" />
                )}
              </button>
            </div>
          )}
        </section>

        {/* 4. SECTION: PROYEK (PROJECTS) */}
        <section id="section-proyek" className="py-14 sm:py-20 space-y-8 scroll-mt-20">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="max-w-xl space-y-2">
              <div className="text-xs font-mono uppercase tracking-widest text-teal-600 dark:text-teal-400 font-semibold">
                {t.sections.proyekKicker}
              </div>
              <h2 className="font-serif text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
                {t.sections.proyekTitle}
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-400">
                {t.sections.proyekSubtitle}
              </p>
            </div>

            {/* Category Filter Tabs */}
            <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-x-auto max-w-full">
              <button
                type="button"
                onClick={() => setSelectedCategory('ALL_CATEGORIES')}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                  selectedCategory === 'ALL_CATEGORIES'
                    ? 'bg-white dark:bg-slate-800 text-slate-950 dark:text-white shadow-sm font-semibold'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {t.sections.proyekAll}
              </button>
              {projectCategories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                    selectedCategory === cat
                      ? 'bg-white dark:bg-slate-800 text-slate-950 dark:text-white shadow-sm font-semibold'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {filteredProjects.length === 0 ? (
            <div className="py-12 text-center text-sm text-slate-500 dark:text-slate-400">
              {t.sections.proyekEmpty}
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {visibleProjects.map((project, index) => (
                  <article
                    key={project.id}
                    onClick={() => setActiveProject(project)}
                    className={`group rounded-2xl overflow-hidden bg-slate-50 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 hover:border-teal-500/50 transition-all cursor-pointer flex flex-col ${
                      index === 0 && visibleProjects.length >= 3 ? 'md:col-span-2' : ''
                    }`}
                  >
                    <div
                      className={`w-full overflow-hidden bg-slate-200 dark:bg-slate-800 relative ${
                        index === 0 && visibleProjects.length >= 3
                          ? 'aspect-[21/9]'
                          : 'aspect-[16/10]'
                      }`}
                    >
                      <ResilientImage
                        src={project.coverUrl}
                        alt={project.title}
                        className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                        fallbackTitle={project.title}
                        fallbackSubtitle={`${project.category} · ${project.year}`}
                      />
                    </div>

                    <div className="p-6 flex-1 flex flex-col justify-between space-y-3">
                      <div className="space-y-2">
                        <div className="flex items-center gap-2 text-xs font-mono text-slate-500 dark:text-slate-400">
                          <span>{project.category}</span>
                          <span aria-hidden="true">·</span>
                          <span>{project.client}</span>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">{project.year}</span>
                        </div>
                        <h3 className="font-serif text-xl font-bold text-slate-900 dark:text-white group-hover:text-teal-600 dark:group-hover:text-teal-400 transition-colors">
                          {project.title}
                        </h3>
                        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed line-clamp-2">
                          {project.summary}
                        </p>
                      </div>

                      <div className="pt-2 flex items-center gap-1.5 text-xs font-semibold text-teal-600 dark:text-teal-400">
                        <span>{t.sections.proyekViewCase}</span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </div>
                    </div>
                  </article>
                ))}
              </div>

              {filteredProjects.length > 3 && (
                <div className="flex justify-center pt-2">
                  <button
                    type="button"
                    onClick={() => setShowAllProjects((prev) => !prev)}
                    className="px-5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 hover:border-teal-500/50 text-xs font-semibold text-slate-800 dark:text-slate-200 transition-colors inline-flex items-center gap-2 cursor-pointer"
                  >
                    <span>
                      {showAllProjects
                        ? t.actions.showLess
                        : `${t.actions.viewMore} (+${filteredProjects.length - 3})`}
                    </span>
                    {showAllProjects ? (
                      <ChevronUp className="w-3.5 h-3.5" />
                    ) : (
                      <ChevronDown className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>
              )}
            </>
          )}
        </section>

        {/* 5. SECTION: SERTIFIKAT (CERTIFICATES) */}
        <section id="section-sertifikat" className="py-14 sm:py-20 space-y-8 scroll-mt-20">
          <div className="max-w-2xl space-y-2">
            <div className="text-xs font-mono uppercase tracking-widest text-teal-600 dark:text-teal-400 font-semibold">
              {t.sections.sertifikatKicker}
            </div>
            <h2 className="font-serif text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
              {t.sections.sertifikatTitle}
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              {t.sections.sertifikatSubtitle}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {visibleCertificates.map((cert) => (
              <div
                key={cert.id}
                className="p-6 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-3 text-xs font-mono text-slate-500 dark:text-slate-400">
                    <span className="flex items-center gap-1.5 text-teal-600 dark:text-teal-400 font-semibold">
                      <Award className="w-4 h-4 shrink-0" />
                      <span>{cert.category || 'Credential'}</span>
                    </span>
                    <span className="tabular-nums">{cert.issueDate}</span>
                  </div>
                  <h3 className="font-serif text-lg font-bold text-slate-900 dark:text-white">
                    {cert.title}
                  </h3>
                  <div className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
                    {cert.issuer}
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-3 text-xs">
                  <span className="font-mono text-slate-500 dark:text-slate-400 truncate">
                    {cert.credentialId
                      ? `${t.sections.sertifikatCredentialId}: ${cert.credentialId}`
                      : cert.issuer}
                  </span>
                  {cert.credentialUrl && (
                    <a
                      href={cert.credentialUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="font-semibold text-teal-600 dark:text-teal-400 hover:underline flex items-center gap-1 shrink-0"
                    >
                      <span>{t.sections.sertifikatVerify}</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>

          {publishedCertificates.length > 2 && (
            <div className="flex justify-center pt-2">
              <button
                type="button"
                onClick={() => setShowAllCertificates((prev) => !prev)}
                className="px-5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 hover:border-teal-500/50 text-xs font-semibold text-slate-800 dark:text-slate-200 transition-colors inline-flex items-center gap-2 cursor-pointer"
              >
                <span>
                  {showAllCertificates
                    ? t.actions.showLess
                    : `${t.actions.viewMore} (+${publishedCertificates.length - 2})`}
                </span>
                {showAllCertificates ? (
                  <ChevronUp className="w-3.5 h-3.5" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5" />
                )}
              </button>
            </div>
          )}
        </section>

        {/* 6. SECTION: KONTAK (CONTACT) */}
        <section id="section-kontak" className="py-14 sm:py-20 scroll-mt-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            <div className="lg:col-span-5 space-y-6">
              <div className="space-y-2">
                <div className="text-xs font-mono uppercase tracking-widest text-teal-600 dark:text-teal-400 font-semibold">
                  {t.sections.kontakKicker}
                </div>
                <h2 className="font-serif text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
                  {t.sections.kontakTitle}
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  {t.sections.kontakSubtitle}
                </p>
              </div>

              <div className="space-y-3 pt-4 border-t border-slate-200 dark:border-slate-800">
                <div className="text-xs font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400 font-semibold">
                  {t.sections.kontakChannels}
                </div>
                <div className="flex flex-col gap-2.5 text-sm">
                  {about.socialLinks.email && (
                    <a
                      href={`mailto:${about.socialLinks.email}`}
                      className="flex items-center gap-3 text-slate-700 dark:text-slate-300 hover:text-teal-600 dark:hover:text-teal-400 transition-colors"
                    >
                      <Mail className="w-4 h-4 text-slate-400" />
                      <span>{about.socialLinks.email}</span>
                    </a>
                  )}
                  {about.socialLinks.github && (
                    <a
                      href={about.socialLinks.github}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center gap-3 text-slate-700 dark:text-slate-300 hover:text-teal-600 dark:hover:text-teal-400 transition-colors"
                    >
                      <Github className="w-4 h-4 text-slate-400" />
                      <span>GitHub</span>
                    </a>
                  )}
                  {about.socialLinks.linkedin && (
                    <a
                      href={about.socialLinks.linkedin}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center gap-3 text-slate-700 dark:text-slate-300 hover:text-teal-600 dark:hover:text-teal-400 transition-colors"
                    >
                      <Linkedin className="w-4 h-4 text-slate-400" />
                      <span>LinkedIn</span>
                    </a>
                  )}
                  {about.socialLinks.instagram && (
                    <a
                      href={about.socialLinks.instagram}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center gap-3 text-slate-700 dark:text-slate-300 hover:text-teal-600 dark:hover:text-teal-400 transition-colors"
                    >
                      <Instagram className="w-4 h-4 text-slate-400" />
                      <span>Instagram</span>
                    </a>
                  )}
                  {about.socialLinks.website && (
                    <a
                      href={about.socialLinks.website}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center gap-3 text-slate-700 dark:text-slate-300 hover:text-teal-600 dark:hover:text-teal-400 transition-colors"
                    >
                      <Globe className="w-4 h-4 text-slate-400" />
                      <span>{about.socialLinks.website}</span>
                    </a>
                  )}
                </div>
              </div>
            </div>

            <div className="lg:col-span-7 p-6 sm:p-8 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800">
              {submitted ? (
                <div className="py-10 text-center space-y-4">
                  <div className="w-12 h-12 rounded-2xl bg-teal-500/15 text-teal-600 dark:text-teal-400 flex items-center justify-center mx-auto">
                    <CheckCircle2 className="w-6 h-6" />
                  </div>
                  <h3 className="font-serif text-xl font-bold text-slate-900 dark:text-white">
                    {t.sections.kontakSentTitle}
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto">
                    {t.sections.kontakSentBody}
                  </p>
                  <button
                    type="button"
                    onClick={() => setSubmitted(false)}
                    className="px-4 py-2 rounded-xl bg-slate-200 dark:bg-slate-800 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:bg-slate-300 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                  >
                    {t.sections.kontakSendAnother}
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmitContact} className="space-y-4">
                  <div className="text-xs font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400 font-semibold">
                    {t.sections.kontakFormTitle}
                  </div>

                  {formError && (
                    <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900 text-xs text-rose-700 dark:text-rose-300">
                      {formError}
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="classic-name"
                        className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                      >
                        {t.sections.kontakName}
                      </label>
                      <input
                        id="classic-name"
                        type="text"
                        value={form.name}
                        onChange={(e) => setForm({ ...form, name: e.target.value })}
                        required
                        maxLength={100}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/40"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="classic-email"
                        className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                      >
                        {t.sections.kontakEmail}
                      </label>
                      <input
                        id="classic-email"
                        type="email"
                        value={form.email}
                        onChange={(e) => setForm({ ...form, email: e.target.value })}
                        required
                        maxLength={120}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/40"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="classic-message"
                      className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                    >
                      {t.sections.kontakMessage}
                    </label>
                    <textarea
                      id="classic-message"
                      rows={4}
                      value={form.message}
                      onChange={(e) => setForm({ ...form, message: e.target.value })}
                      required
                      maxLength={3000}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/40 resize-none"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full py-3 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-xs sm:text-sm font-semibold transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                  >
                    <Send className="w-4 h-4" />
                    <span>
                      {submitting ? t.sections.kontakSending : t.sections.kontakSend}
                    </span>
                  </button>
                </form>
              )}
            </div>
          </div>
        </section>
      </main>

      {/* Clean Footer */}
      <footer className="border-t border-slate-200 dark:border-slate-800 py-8">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
          <div>
            © {new Date().getFullYear()} {about.fullName || settings.ownerName} ·{' '}
            {settings.siteTitle}
          </div>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={onOpenPdfPage}
              className="hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
            >
              {t.actions.generatePdf}
            </button>
            <button
              type="button"
              onClick={() => setViewMode('ocean')}
              className="hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
            >
              {t.actions.oceanMode}
            </button>
            <button
              type="button"
              onClick={onOpenAdmin}
              className="hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
            >
              {t.actions.admin}
            </button>
          </div>
        </div>
      </footer>

      {/* Case Study Lightbox Modal */}
      {activeProject && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
          aria-label={activeProject.title}
        >
          <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-3xl w-full max-h-[90vh] overflow-y-auto border border-slate-200 dark:border-slate-800 shadow-2xl p-6 sm:p-8 space-y-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 font-mono mb-1">
                  <span>{activeProject.category}</span>
                  <span aria-hidden="true">·</span>
                  <span>{activeProject.client}</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">{activeProject.year}</span>
                </div>
                <h2 className="font-serif text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
                  {activeProject.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setActiveProject(null)}
                aria-label="Close case study"
                className="p-2 text-slate-500 hover:text-slate-900 dark:hover:text-white rounded-xl bg-slate-100 dark:bg-slate-800 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="rounded-2xl overflow-hidden aspect-[16/9] bg-slate-100 dark:bg-slate-800">
              <ResilientImage
                src={activeProject.coverUrl}
                alt={activeProject.title}
                className="w-full h-full object-cover"
                fallbackTitle={activeProject.title}
                fallbackSubtitle={activeProject.client}
              />
            </div>

            <div className="text-sm sm:text-base text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-line">
              {activeProject.description || activeProject.summary}
            </div>

            {activeProject.galleryUrls && activeProject.galleryUrls.length > 0 && (
              <div className="space-y-3 pt-4 border-t border-slate-200 dark:border-slate-800">
                <h3 className="text-xs uppercase font-mono tracking-wider text-slate-500 dark:text-slate-400 font-semibold">
                  {t.sections.proyekGalleryTitle}
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {activeProject.galleryUrls.map((url, idx) => (
                    <div
                      key={idx}
                      className="rounded-xl overflow-hidden aspect-[4/3] bg-slate-100 dark:bg-slate-800"
                    >
                      <ResilientImage
                        src={url}
                        alt={`${activeProject.title} gallery ${idx + 1}`}
                        className="w-full h-full object-cover"
                        fallbackTitle={activeProject.title}
                        fallbackSubtitle={`${idx + 1}`}
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
