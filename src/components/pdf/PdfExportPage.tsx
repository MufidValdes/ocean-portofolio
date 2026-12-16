/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Eye,
  FileDown,
  FileText,
  Monitor,
  Moon,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldCheck,
  Sun,
  X,
} from 'lucide-react';
import { TRANSLATIONS } from '../../config/i18n';
import { useContent } from '../../context/ContentContext';
import { usePreferences } from '../../context/PreferencesContext';
import {
  buildPortfolioPdf,
  DEFAULT_ATS_OPTIONS,
  DEFAULT_SELECTED_ITEM_IDS,
  filterSelectedItems,
  PDF_PAPER_SPECS,
  PdfAccentPreset,
  PdfAtsChecklist,
  PdfDensityPreset,
  PdfExportOptions,
  PdfFontFamily,
  PdfMarginPreset,
  PdfOrientation,
  PdfPaperSize,
  PdfSectionToggles,
  PdfSelectedItemIds,
  PdfTemplateStyle,
} from '../../lib/pdfGenerator';
import { PortfolioLanguage } from '../../types/content';
import { ResilientImage } from '../ui/ResilientImage';

interface PdfExportPageProps {
  onBack: () => void;
}

type SelectableSectionKey = keyof PdfSelectedItemIds;

interface SelectableRowItem {
  id: string;
  title: string;
  meta: string;
  searchBlob: string;
}

const PAPER_ORDER: PdfPaperSize[] = ['a4', 'letter', 'f4', 'legal', 'b5'];
const TEMPLATE_ORDER: PdfTemplateStyle[] = ['ats', 'editorial', 'compact', 'portfolio'];
const ATS_KEYS: (keyof PdfAtsChecklist)[] = [
  'singleColumnOrder',
  'standardSystemFont',
  'excludeProfilePhoto',
  'standardSectionHeadings',
  'plainContactHeader',
  'asciiBulletsAndDates',
  'noDecorativeGraphics',
];

interface FlexibleItemChecklistProps {
  items: SelectableRowItem[];
  selectedIds: string[] | null | undefined;
  onChangeSelectedIds: (nextIds: string[] | null) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  isExpanded: boolean;
  onToggleExpand: () => void;
  labels: {
    selectAll: string;
    clearAll: string;
    searchPlaceholder: string;
    selectedSuffix: string;
    noMatchingItems: string;
    noneSelectedNote: string;
    chooseItemsLabel: string;
    collapseItemsLabel: string;
  };
}

const FlexibleItemChecklist: React.FC<FlexibleItemChecklistProps> = ({
  items,
  selectedIds,
  onChangeSelectedIds,
  searchQuery,
  onSearchChange,
  isExpanded,
  onToggleExpand,
  labels,
}) => {
  const allIds = useMemo(() => items.map((i) => i.id), [items]);
  const activeSet = useMemo(() => {
    if (selectedIds === null || selectedIds === undefined) {
      return new Set(allIds);
    }
    return new Set(selectedIds.filter((id) => allIds.includes(id)));
  }, [selectedIds, allIds]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return items;
    return items.filter((item) => item.searchBlob.includes(q));
  }, [items, searchQuery]);

  const toggleItem = (id: string) => {
    const next = new Set(activeSet);
    if (next.has(id)) {
      next.delete(id);
    } else {
      next.add(id);
    }
    onChangeSelectedIds(Array.from(next));
  };

  const handleSelectAll = () => {
    if (!searchQuery.trim()) {
      onChangeSelectedIds(allIds);
      return;
    }
    const next = new Set(activeSet);
    filteredItems.forEach((item) => next.add(item.id));
    onChangeSelectedIds(Array.from(next));
  };

  const handleClearAll = () => {
    if (!searchQuery.trim()) {
      onChangeSelectedIds([]);
      return;
    }
    const next = new Set(activeSet);
    filteredItems.forEach((item) => next.delete(item.id));
    onChangeSelectedIds(Array.from(next));
  };

  if (items.length === 0) return null;

  return (
    <div className="pl-7 pt-1.5 space-y-2">
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
          {activeSet.size} / {items.length} {labels.selectedSuffix}
        </span>
        <button
          type="button"
          onClick={onToggleExpand}
          className="text-xs font-medium text-teal-600 dark:text-teal-400 hover:text-teal-700 dark:hover:text-teal-300 inline-flex items-center gap-1 cursor-pointer"
        >
          <span>{isExpanded ? labels.collapseItemsLabel : labels.chooseItemsLabel}</span>
          {isExpanded ? (
            <ChevronUp className="w-3.5 h-3.5" />
          ) : (
            <ChevronDown className="w-3.5 h-3.5" />
          )}
        </button>
      </div>

      {activeSet.size === 0 && (
        <div className="text-[11px] text-amber-700 dark:text-amber-300">
          {labels.noneSelectedNote}
        </div>
      )}

      {isExpanded && (
        <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 space-y-2.5">
          {/* Search Input & Quick Actions */}
          <div className="flex flex-col gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder={labels.searchPlaceholder}
                className="w-full pl-8 pr-7 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500/35"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => onSearchChange('')}
                  aria-label="Clear filter"
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>

            <div className="flex items-center justify-between gap-2 text-[11px]">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleSelectAll}
                  className="px-2 py-1 rounded-md bg-slate-100 dark:bg-slate-900 hover:bg-teal-500/10 text-slate-700 dark:text-slate-300 hover:text-teal-700 dark:hover:text-teal-300 font-medium transition-colors cursor-pointer"
                >
                  {labels.selectAll}
                </button>
                <button
                  type="button"
                  onClick={handleClearAll}
                  className="px-2 py-1 rounded-md bg-slate-100 dark:bg-slate-900 hover:bg-rose-500/10 text-slate-700 dark:text-slate-300 hover:text-rose-700 dark:hover:text-rose-300 font-medium transition-colors cursor-pointer"
                >
                  {labels.clearAll}
                </button>
              </div>
              <span className="font-mono text-slate-400 tabular-nums">
                {filteredItems.length} / {items.length}
              </span>
            </div>
          </div>

          {/* Individual Item Checkboxes */}
          <div className="max-h-52 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-900 pr-1">
            {filteredItems.length === 0 ? (
              <div className="py-4 text-center text-xs text-slate-500 dark:text-slate-400">
                {labels.noMatchingItems}
              </div>
            ) : (
              filteredItems.map((item) => {
                const isChecked = activeSet.has(item.id);
                return (
                  <label
                    key={item.id}
                    className="py-2 flex items-start gap-2.5 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-900/60 px-1.5 rounded-lg transition-colors"
                  >
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={() => toggleItem(item.id)}
                      className="mt-0.5 w-3.5 h-3.5 rounded accent-teal-600 cursor-pointer shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-medium text-slate-900 dark:text-slate-100 leading-snug">
                        {item.title}
                      </div>
                      {item.meta && (
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                          {item.meta}
                        </div>
                      )}
                    </div>
                  </label>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export const PdfExportPage: React.FC<PdfExportPageProps> = ({ onBack }) => {
  const { settings, about, technologies, education, projects, certificates } =
    useContent();
  const { language: uiLanguage, toggleLanguage, themeMode, cycleTheme } =
    usePreferences();

  const t = TRANSLATIONS[uiLanguage];
  const ps = t.pdfStudio;

  const portraitSrc =
    about.avatarUrl &&
    !about.avatarUrl.includes('photo-1534528741775-53994a69daeb')
      ? about.avatarUrl
      : '/assets/aistudio/profile_me_25d95796.png';

  const [options, setOptions] = useState<PdfExportOptions>(() => ({
    ...DEFAULT_ATS_OPTIONS,
    language: uiLanguage,
    selectedItemIds: { ...DEFAULT_SELECTED_ITEM_IDS },
  }));

  // Per-section search filter & expand state for flexible item checklists
  const [itemSearch, setItemSearch] = useState<Record<SelectableSectionKey, string>>({
    technologies: '',
    education: '',
    projects: '',
    certificates: '',
  });

  const [expandedPickers, setExpandedPickers] = useState<
    Record<SelectableSectionKey, boolean>
  >({
    technologies: false,
    education: true,
    projects: true,
    certificates: true,
  });

  const [previewMode, setPreviewMode] = useState<'layout' | 'rendered'>('layout');
  const [renderedPdfUrl, setRenderedPdfUrl] = useState<string | null>(null);
  const [renderedPageCount, setRenderedPageCount] = useState<number>(1);
  const [isRenderingPreview, setIsRenderingPreview] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [lastDownloadedFile, setLastDownloadedFile] = useState<string | null>(null);

  const resolvedAbout = useMemo(
    () => ({ ...about, avatarUrl: portraitSrc }),
    [about, portraitSrc]
  );

  // Full published pools from DB (for checklists)
  const allPublishedTech = useMemo(
    () => filterSelectedItems(technologies, null),
    [technologies]
  );
  const allPublishedEdu = useMemo(
    () => filterSelectedItems(education, null),
    [education]
  );
  const allPublishedProjects = useMemo(
    () => filterSelectedItems(projects, null),
    [projects]
  );
  const allPublishedCerts = useMemo(
    () => filterSelectedItems(certificates, null),
    [certificates]
  );

  // Filtered subsets selected by user (100% parity with PDF binary compiler)
  const selectedTech = useMemo(
    () => filterSelectedItems(technologies, options.selectedItemIds?.technologies),
    [technologies, options.selectedItemIds?.technologies]
  );

  const selectedTechGrouped = useMemo(() => {
    const map = new Map<string, typeof selectedTech>();
    for (const item of selectedTech) {
      const cat = item.category || 'General';
      if (!map.has(cat)) map.set(cat, []);
      map.get(cat)!.push(item);
    }
    return Array.from(map.entries());
  }, [selectedTech]);

  const selectedEdu = useMemo(
    () => filterSelectedItems(education, options.selectedItemIds?.education),
    [education, options.selectedItemIds?.education]
  );

  const selectedProjects = useMemo(
    () => filterSelectedItems(projects, options.selectedItemIds?.projects),
    [projects, options.selectedItemIds?.projects]
  );

  const selectedCerts = useMemo(
    () => filterSelectedItems(certificates, options.selectedItemIds?.certificates),
    [certificates, options.selectedItemIds?.certificates]
  );

  // Checklist UI row representations
  const techChecklistRows = useMemo<SelectableRowItem[]>(
    () =>
      allPublishedTech.map((tech) => ({
        id: tech.id,
        title: tech.name,
        meta: `${tech.category} · ${tech.level}`,
        searchBlob: `${tech.name} ${tech.category} ${tech.level} ${tech.summary || ''}`.toLowerCase(),
      })),
    [allPublishedTech]
  );

  const eduChecklistRows = useMemo<SelectableRowItem[]>(
    () =>
      allPublishedEdu.map((edu) => ({
        id: edu.id,
        title: edu.institution,
        meta: [edu.degree, edu.fieldOfStudy, `${edu.startYear} - ${edu.endYear}`]
          .filter(Boolean)
          .join(' · '),
        searchBlob: `${edu.institution} ${edu.degree} ${edu.fieldOfStudy} ${edu.location}`.toLowerCase(),
      })),
    [allPublishedEdu]
  );

  const projectChecklistRows = useMemo<SelectableRowItem[]>(
    () =>
      allPublishedProjects.map((proj) => ({
        id: proj.id,
        title: proj.title,
        meta: [proj.category, proj.client, String(proj.year)]
          .filter(Boolean)
          .join(' · '),
        searchBlob: `${proj.title} ${proj.category} ${proj.client} ${proj.year} ${proj.summary}`.toLowerCase(),
      })),
    [allPublishedProjects]
  );

  const certChecklistRows = useMemo<SelectableRowItem[]>(
    () =>
      allPublishedCerts.map((cert) => ({
        id: cert.id,
        title: cert.title,
        meta: [cert.issuer, cert.category, cert.issueDate].filter(Boolean).join(' · '),
        searchBlob: `${cert.title} ${cert.issuer} ${cert.category} ${cert.issueDate} ${cert.credentialId || ''}`.toLowerCase(),
      })),
    [allPublishedCerts]
  );

  const atsPassedCount = useMemo(
    () => ATS_KEYS.filter((k) => options.atsChecklist[k]).length,
    [options.atsChecklist]
  );

  const paperSpec = PDF_PAPER_SPECS[options.paperSize];
  const activeDims = useMemo(() => {
    const w =
      options.orientation === 'portrait' ? paperSpec.widthMm : paperSpec.heightMm;
    const h =
      options.orientation === 'portrait' ? paperSpec.heightMm : paperSpec.widthMm;
    return { widthMm: w, heightMm: h };
  }, [paperSpec, options.orientation]);

  useEffect(() => {
    return () => {
      if (renderedPdfUrl) {
        URL.revokeObjectURL(renderedPdfUrl);
      }
    };
  }, [renderedPdfUrl]);

  const refreshRenderedBlob = useCallback(async () => {
    setIsRenderingPreview(true);
    try {
      const res = await buildPortfolioPdf(
        {
          settings,
          about: resolvedAbout,
          technologies,
          education,
          projects,
          certificates,
        },
        options
      );
      setRenderedPageCount(res.pageCount);
      const nextUrl = URL.createObjectURL(res.blob);
      setRenderedPdfUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return nextUrl;
      });
    } finally {
      setIsRenderingPreview(false);
    }
  }, [settings, resolvedAbout, technologies, education, projects, certificates, options]);

  useEffect(() => {
    if (previewMode === 'rendered') {
      const timer = window.setTimeout(() => {
        refreshRenderedBlob();
      }, 180);
      return () => window.clearTimeout(timer);
    }
  }, [previewMode, refreshRenderedBlob]);

  const handleDownloadPdf = async () => {
    setIsDownloading(true);
    try {
      const res = await buildPortfolioPdf(
        {
          settings,
          about: resolvedAbout,
          technologies,
          education,
          projects,
          certificates,
        },
        options
      );
      setRenderedPageCount(res.pageCount);
      res.doc.save(res.filename);
      setLastDownloadedFile(res.filename);
    } finally {
      window.setTimeout(() => setIsDownloading(false), 300);
    }
  };

  const applyTemplatePreset = (template: PdfTemplateStyle) => {
    if (template === 'ats') {
      setOptions((prev) => ({
        ...prev,
        template: 'ats',
        fontFamily: 'helvetica',
        marginPreset: 'standard',
        densityPreset: 'standard',
        accentPreset: 'monochrome',
        atsChecklist: {
          singleColumnOrder: true,
          standardSystemFont: true,
          excludeProfilePhoto: true,
          standardSectionHeadings: true,
          plainContactHeader: true,
          asciiBulletsAndDates: true,
          noDecorativeGraphics: true,
        },
        sections: {
          ...prev.sections,
          projectFullDetail: false,
          clientsAndProcess: false,
        },
      }));
      return;
    }

    if (template === 'editorial') {
      setOptions((prev) => ({
        ...prev,
        template: 'editorial',
        fontFamily: 'times',
        marginPreset: 'standard',
        densityPreset: 'standard',
        accentPreset: 'teal',
        atsChecklist: {
          singleColumnOrder: false,
          standardSystemFont: true,
          excludeProfilePhoto: false,
          standardSectionHeadings: false,
          plainContactHeader: false,
          asciiBulletsAndDates: false,
          noDecorativeGraphics: false,
        },
        sections: {
          ...prev.sections,
          projectFullDetail: false,
          clientsAndProcess: true,
        },
      }));
      return;
    }

    if (template === 'compact') {
      setOptions((prev) => ({
        ...prev,
        template: 'compact',
        fontFamily: 'helvetica',
        marginPreset: 'narrow',
        densityPreset: 'compact',
        accentPreset: 'monochrome',
        atsChecklist: {
          singleColumnOrder: true,
          standardSystemFont: true,
          excludeProfilePhoto: true,
          standardSectionHeadings: true,
          plainContactHeader: true,
          asciiBulletsAndDates: true,
          noDecorativeGraphics: true,
        },
        sections: {
          ...prev.sections,
          projectFullDetail: false,
          clientsAndProcess: false,
        },
      }));
      return;
    }

    setOptions((prev) => ({
      ...prev,
      template: 'portfolio',
      fontFamily: 'helvetica',
      marginPreset: 'standard',
      densityPreset: 'comfortable',
      accentPreset: 'navy',
      atsChecklist: {
        singleColumnOrder: false,
        standardSystemFont: true,
        excludeProfilePhoto: false,
        standardSectionHeadings: false,
        plainContactHeader: false,
        asciiBulletsAndDates: false,
        noDecorativeGraphics: false,
      },
      sections: {
        summary: true,
        technologies: true,
        techShowLevel: true,
        education: true,
        projects: true,
        projectFullDetail: true,
        certificates: true,
        clientsAndProcess: true,
        pageNumbers: true,
      },
    }));
  };

  const toggleAtsRule = (key: keyof PdfAtsChecklist) => {
    setOptions((prev) => ({
      ...prev,
      atsChecklist: {
        ...prev.atsChecklist,
        [key]: !prev.atsChecklist[key],
      },
    }));
  };

  const toggleSection = (key: keyof PdfSectionToggles) => {
    setOptions((prev) => ({
      ...prev,
      sections: {
        ...prev.sections,
        [key]: !prev.sections[key],
      },
    }));
  };

  const updateSelectedIds = (key: SelectableSectionKey, ids: string[] | null) => {
    setOptions((prev) => ({
      ...prev,
      selectedItemIds: {
        ...(prev.selectedItemIds || DEFAULT_SELECTED_ITEM_IDS),
        [key]: ids,
      },
    }));
  };

  const handleReset = () => {
    setOptions({
      ...DEFAULT_ATS_OPTIONS,
      language: uiLanguage,
      selectedItemIds: { ...DEFAULT_SELECTED_ITEM_IDS },
    });
    setItemSearch({
      technologies: '',
      education: '',
      projects: '',
      certificates: '',
    });
    setLastDownloadedFile(null);
  };

  const docIsId = options.language === 'id';
  const bulletChar = options.atsChecklist.asciiBulletsAndDates ? '-' : '•';
  const showPhotoPreview =
    !options.atsChecklist.excludeProfilePhoto &&
    !options.atsChecklist.noDecorativeGraphics &&
    Boolean(portraitSrc);

  const previewAccentClass =
    options.atsChecklist.noDecorativeGraphics || options.accentPreset === 'monochrome'
      ? 'text-slate-900 border-slate-900'
      : options.accentPreset === 'navy'
      ? 'text-blue-900 border-blue-900'
      : 'text-teal-700 border-teal-700';

  const previewFontClass =
    options.fontFamily === 'times'
      ? 'font-serif'
      : options.fontFamily === 'courier' && !options.atsChecklist.standardSystemFont
      ? 'font-mono'
      : 'font-sans';

  const previewPaddingClass =
    options.marginPreset === 'narrow'
      ? 'p-5 sm:p-6'
      : options.marginPreset === 'wide'
      ? 'p-8 sm:p-11'
      : 'p-6 sm:p-8';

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

  const pickerLabels = {
    selectAll: ps.selectAll,
    clearAll: ps.clearAll,
    searchPlaceholder: ps.searchItemsPlaceholder,
    selectedSuffix: ps.selectedSuffix,
    noMatchingItems: ps.noMatchingItems,
    noneSelectedNote: ps.noneSelectedNote,
    chooseItemsLabel: ps.chooseItemsLabel,
    collapseItemsLabel: ps.collapseItemsLabel,
  };

  return (
    <div className="min-h-screen bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors">
      {/* 3-Zone Top Navigation Contract */}
      <header className="sticky top-0 z-30 border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-950/95 backdrop-blur-xl">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-6">
          {/* Zone 1: Back & Wordmark */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onBack}
              className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 hover:border-teal-500/50 text-xs font-medium text-slate-700 dark:text-slate-200 transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>{ps.backToPortfolio}</span>
            </button>
            <span className="hidden md:inline font-serif font-bold text-sm text-slate-900 dark:text-white whitespace-nowrap shrink-0">
              {about.fullName || settings.ownerName}
            </span>
          </div>

          {/* Zone 2: Preset Switcher */}
          <div className="hidden lg:flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={() => applyTemplatePreset('ats')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                options.template === 'ats'
                  ? 'bg-white dark:bg-slate-800 text-slate-950 dark:text-white shadow-sm font-semibold'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {ps.presetAtsBtn}
            </button>
            <button
              type="button"
              onClick={() => applyTemplatePreset('editorial')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                options.template === 'editorial'
                  ? 'bg-white dark:bg-slate-800 text-slate-950 dark:text-white shadow-sm font-semibold'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {ps.presetEditorialBtn}
            </button>
            <button
              type="button"
              onClick={() => applyTemplatePreset('portfolio')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                options.template === 'portfolio'
                  ? 'bg-white dark:bg-slate-800 text-slate-950 dark:text-white shadow-sm font-semibold'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {ps.presetCompleteBtn}
            </button>
          </div>

          {/* Zone 3: Language, Theme & Primary Download CTA */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={toggleLanguage}
              className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-xs font-mono font-semibold text-slate-700 dark:text-slate-200 hover:border-teal-500/50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              title="Switch UI Language (ID / EN)"
            >
              {uiLanguage.toUpperCase()}
            </button>

            <button
              type="button"
              onClick={cycleTheme}
              className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-teal-500/50 transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
              title={themeLabel}
            >
              {themeIcon}
              <span className="hidden xl:inline">{themeLabel}</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadPdf}
              disabled={isDownloading}
              className="px-4 py-2 rounded-lg bg-teal-600 hover:bg-teal-500 text-white text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-60 shadow-sm"
            >
              <FileDown className="w-3.5 h-3.5" />
              <span>{isDownloading ? ps.downloadingBtn : ps.downloadBtn}</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-[1400px] mx-auto px-4 sm:px-6 py-8 space-y-6">
        {/* Page Heading & Deterministic Document Summary Strip */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-slate-200 dark:border-slate-800">
          <div className="max-w-3xl space-y-1.5">
            <h1 className="font-serif text-2xl sm:text-3xl font-bold tracking-tight text-slate-950 dark:text-white text-balance">
              {ps.pageTitle}
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              {ps.pageSubtitle}
            </p>
            <div className="pt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
              <span>{paperSpec.label}</span>
              <span aria-hidden="true">·</span>
              <span>
                {activeDims.widthMm} × {activeDims.heightMm} mm
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {options.orientation === 'portrait'
                  ? ps.portraitLabel
                  : ps.landscapeLabel}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {atsPassedCount} / {ATS_KEYS.length} {ps.atsReadinessLabel}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {selectedProjects.length}/{allPublishedProjects.length}{' '}
                {t.nav.proyek}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {selectedCerts.length}/{allPublishedCerts.length}{' '}
                {t.nav.sertifikat}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap shrink-0">
            <button
              type="button"
              onClick={handleReset}
              className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 hover:border-slate-300 dark:hover:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-300 transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{ps.resetDefaults}</span>
            </button>
          </div>
        </div>

        {/* Download Confirmation Notice */}
        {lastDownloadedFile && (
          <div className="p-4 rounded-2xl border border-teal-500/30 bg-teal-50 dark:bg-teal-950/40 flex items-center justify-between gap-4 text-xs sm:text-sm text-teal-900 dark:text-teal-200">
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0" />
              <span>
                {ps.downloadedToast}{' '}
                <strong className="font-mono">{lastDownloadedFile}</strong>
              </span>
            </div>
            <button
              type="button"
              onClick={() => setLastDownloadedFile(null)}
              className="text-xs font-semibold text-teal-700 dark:text-teal-300 hover:underline cursor-pointer shrink-0"
            >
              OK
            </button>
          </div>
        )}

        {/* Workspace Grid: LEFT = Preview Canvas (~58%), RIGHT = Scrollable Sticky Settings (~42%) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
          {/* LEFT COLUMN: Real-Time Paper Preview & Rendered PDF Viewer */}
          <div className="lg:col-span-7 space-y-4">
            {/* Preview Toolbar */}
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
              <div className="inline-flex p-1 rounded-xl bg-slate-200/70 dark:bg-slate-800">
                <button
                  type="button"
                  onClick={() => setPreviewMode('layout')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors flex items-center gap-1.5 cursor-pointer ${
                    previewMode === 'layout'
                      ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-sm font-semibold'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>{ps.tabLayoutPreview}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewMode('rendered')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors flex items-center gap-1.5 cursor-pointer ${
                    previewMode === 'rendered'
                      ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-sm font-semibold'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>{ps.tabRenderedPdf}</span>
                </button>
              </div>

              <div className="flex items-center gap-2">
                {previewMode === 'rendered' && (
                  <button
                    type="button"
                    onClick={refreshRenderedBlob}
                    disabled={isRenderingPreview}
                    className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-medium text-slate-700 dark:text-slate-200 flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    <RefreshCw
                      className={`w-3.5 h-3.5 ${isRenderingPreview ? 'animate-spin' : ''}`}
                    />
                    <span>{ps.refreshRenderedPdf}</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleDownloadPdf}
                  disabled={isDownloading}
                  className="px-4 py-1.5 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-950 hover:bg-slate-800 dark:hover:bg-slate-200 text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <FileDown className="w-3.5 h-3.5" />
                  <span>{isDownloading ? ps.downloadingBtn : ps.downloadBtn}</span>
                </button>
              </div>
            </div>

            {/* Preview Canvas */}
            <div className="p-4 sm:p-6 rounded-2xl bg-slate-200/70 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden">
              <div className="flex items-center justify-between text-xs font-mono text-slate-600 dark:text-slate-400 mb-3 tabular-nums">
                <span>
                  {ps.previewHeading} · {paperSpec.label} ({activeDims.widthMm} ×{' '}
                  {activeDims.heightMm} mm)
                </span>
                {previewMode === 'rendered' && (
                  <span>
                    {renderedPageCount}{' '}
                    {uiLanguage === 'id' ? 'Halaman' : 'Pages'}
                  </span>
                )}
              </div>

              {previewMode === 'rendered' ? (
                <div className="relative rounded-xl overflow-hidden bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 min-h-[640px]">
                  {isRenderingPreview && (
                    <div className="absolute inset-0 z-10 bg-white/80 dark:bg-slate-950/80 flex items-center justify-center text-xs font-medium text-slate-700 dark:text-slate-200">
                      {ps.renderingPdf}
                    </div>
                  )}
                  {renderedPdfUrl ? (
                    <iframe
                      title="Rendered PDF Preview"
                      src={renderedPdfUrl}
                      className="w-full h-[760px] border-0"
                    />
                  ) : null}
                </div>
              ) : (
                <div className="flex justify-center">
                  {/* Live Scaled White Paper Sheet */}
                  <div
                    className={`w-full max-w-[740px] bg-white text-slate-900 shadow-xl border border-slate-300 rounded-sm overflow-y-auto transition-all ${previewFontClass} ${previewPaddingClass}`}
                    style={{
                      aspectRatio: `${activeDims.widthMm} / ${activeDims.heightMm}`,
                      maxHeight: '860px',
                    }}
                  >
                    {/* Header Block */}
                    <div className="flex items-start justify-between gap-4 pb-3 border-b-2 border-slate-900">
                      <div className="space-y-1 min-w-0">
                        <div
                          className={`font-bold tracking-tight text-slate-950 leading-tight ${
                            options.densityPreset === 'compact'
                              ? 'text-lg'
                              : options.densityPreset === 'comfortable'
                              ? 'text-2xl'
                              : 'text-xl'
                          }`}
                        >
                          {resolvedAbout.fullName || settings.ownerName}
                        </div>
                        <div className="text-xs text-slate-700 leading-snug">
                          {resolvedAbout.headline || settings.tagline}
                        </div>
                        <div className="text-[10px] text-slate-500 pt-0.5 break-all">
                          {[
                            resolvedAbout.socialLinks.email,
                            resolvedAbout.socialLinks.website,
                            resolvedAbout.socialLinks.linkedin,
                            resolvedAbout.socialLinks.github,
                          ]
                            .filter(Boolean)
                            .join(
                              options.atsChecklist.plainContactHeader ? ' | ' : '  ·  '
                            )}
                        </div>
                      </div>

                      {showPhotoPreview && (
                        <div className="w-16 h-20 rounded-md overflow-hidden border border-slate-300 shrink-0 bg-slate-100">
                          <ResilientImage
                            src={portraitSrc}
                            alt={resolvedAbout.fullName}
                            className="w-full h-full object-cover object-top"
                            fallbackTitle={resolvedAbout.fullName}
                          />
                        </div>
                      )}
                    </div>

                    {/* Preview Body */}
                    <div
                      className={`mt-4 space-y-4 ${
                        options.densityPreset === 'compact'
                          ? 'text-[10px] leading-snug'
                          : options.densityPreset === 'comfortable'
                          ? 'text-xs leading-relaxed'
                          : 'text-[11px] leading-normal'
                      }`}
                    >
                      {options.sections.summary && resolvedAbout.bio && (
                        <section className="space-y-1.5">
                          <h3
                            className={`text-[10px] font-bold uppercase tracking-wider border-b pb-0.5 ${previewAccentClass}`}
                          >
                            {options.atsChecklist.standardSectionHeadings
                              ? docIsId
                                ? 'Ringkasan Profesional'
                                : 'Professional Summary'
                              : docIsId
                              ? 'Ringkasan Profil & Visi'
                              : 'Profile Summary'}
                          </h3>
                          <p className="text-slate-700 whitespace-pre-line">
                            {options.template === 'compact'
                              ? resolvedAbout.bio.split('\n\n')[0]
                              : resolvedAbout.bio}
                          </p>
                        </section>
                      )}

                      {options.sections.clientsAndProcess &&
                        resolvedAbout.clients.length > 0 && (
                          <section className="space-y-1">
                            <div className="font-bold text-[10px] text-slate-900">
                              {docIsId
                                ? 'Mitra & Klien Terpilih:'
                                : 'Selected Clients & Studios:'}
                            </div>
                            <p className="text-slate-700">
                              {resolvedAbout.clients.join(', ')}
                            </p>
                          </section>
                        )}

                      {options.sections.technologies &&
                        selectedTechGrouped.length > 0 && (
                          <section className="space-y-1.5">
                            <h3
                              className={`text-[10px] font-bold uppercase tracking-wider border-b pb-0.5 ${previewAccentClass}`}
                            >
                              {options.atsChecklist.standardSectionHeadings
                                ? docIsId
                                  ? 'Keahlian Teknis'
                                  : 'Technical Skills'
                                : docIsId
                                ? 'Teknologi & Arsitektur Sistem'
                                : 'Technical Stack'}
                            </h3>
                            <div className="space-y-1">
                              {selectedTechGrouped.map(([cat, items]) => (
                                <div key={cat} className="text-slate-800">
                                  <span className="font-bold">{cat}: </span>
                                  <span className="text-slate-700">
                                    {items
                                      .map((i) =>
                                        options.sections.techShowLevel
                                          ? `${i.name} (${i.level})`
                                          : i.name
                                      )
                                      .join(', ')}
                                  </span>
                                </div>
                              ))}
                            </div>
                          </section>
                        )}

                      {options.sections.education && selectedEdu.length > 0 && (
                        <section className="space-y-1.5">
                          <h3
                            className={`text-[10px] font-bold uppercase tracking-wider border-b pb-0.5 ${previewAccentClass}`}
                          >
                            {options.atsChecklist.standardSectionHeadings
                              ? docIsId
                                ? 'Pendidikan'
                                : 'Education'
                              : docIsId
                              ? 'Riwayat Pendidikan & Akademik'
                              : 'Academic Background'}
                          </h3>
                          <div className="space-y-2">
                            {selectedEdu.map((edu) => (
                              <div key={edu.id}>
                                <div className="flex items-baseline justify-between gap-2">
                                  <span className="font-bold text-slate-900">
                                    {edu.institution}
                                  </span>
                                  <span className="text-[10px] text-slate-500 tabular-nums shrink-0">
                                    {edu.startYear} - {edu.endYear}
                                  </span>
                                </div>
                                <div className="italic text-slate-700">
                                  {[edu.degree, edu.fieldOfStudy, edu.location]
                                    .filter(Boolean)
                                    .join(' | ')}
                                </div>
                                {edu.highlights && (
                                  <div className="text-slate-600">
                                    {bulletChar} {edu.highlights}
                                  </div>
                                )}
                              </div>
                            ))}
                          </div>
                        </section>
                      )}

                      {options.sections.projects && selectedProjects.length > 0 && (
                        <section className="space-y-1.5">
                          <h3
                            className={`text-[10px] font-bold uppercase tracking-wider border-b pb-0.5 ${previewAccentClass}`}
                          >
                            {options.atsChecklist.standardSectionHeadings
                              ? docIsId
                                ? 'Pengalaman Proyek'
                                : 'Selected Projects'
                              : docIsId
                              ? 'Proyek & Studi Kasus Terpilih'
                              : 'Projects & Case Studies'}
                          </h3>
                          <div className="space-y-2">
                            {(options.template === 'compact'
                              ? selectedProjects.slice(0, 4)
                              : selectedProjects
                            ).map((proj) => (
                              <div key={proj.id}>
                                <div className="flex items-baseline justify-between gap-2">
                                  <span className="font-bold text-slate-900">
                                    {proj.title}
                                  </span>
                                  <span className="text-[10px] text-slate-500 tabular-nums shrink-0">
                                    {proj.category} | {proj.year}
                                  </span>
                                </div>
                                {proj.client && (
                                  <div className="text-[10px] font-semibold text-slate-700">
                                    {docIsId ? 'Klien / Mitra' : 'Client'}: {proj.client}
                                  </div>
                                )}
                                <div className="text-slate-700">
                                  {bulletChar}{' '}
                                  {options.sections.projectFullDetail && proj.description
                                    ? proj.description
                                    : proj.summary}
                                </div>
                              </div>
                            ))}
                          </div>
                        </section>
                      )}

                      {options.sections.certificates && selectedCerts.length > 0 && (
                        <section className="space-y-1.5">
                          <h3
                            className={`text-[10px] font-bold uppercase tracking-wider border-b pb-0.5 ${previewAccentClass}`}
                          >
                            {options.atsChecklist.standardSectionHeadings
                              ? docIsId
                                ? 'Sertifikasi'
                                : 'Certifications'
                              : docIsId
                              ? 'Sertifikat & Kredensial Profesional'
                              : 'Professional Certifications'}
                          </h3>
                          <div className="space-y-1.5">
                            {selectedCerts.map((cert) => (
                              <div key={cert.id}>
                                <div className="flex items-baseline justify-between gap-2">
                                  <span className="font-bold text-slate-900">
                                    {cert.title}
                                  </span>
                                  <span className="text-[10px] text-slate-500 tabular-nums shrink-0">
                                    {cert.issueDate}
                                  </span>
                                </div>
                                <div className="text-slate-600">
                                  {bulletChar}{' '}
                                  {[
                                    cert.issuer,
                                    cert.category,
                                    cert.credentialId ? `ID: ${cert.credentialId}` : '',
                                  ]
                                    .filter(Boolean)
                                    .join(' | ')}
                                </div>
                              </div>
                            ))}
                          </div>
                        </section>
                      )}

                      {options.sections.pageNumbers && (
                        <div className="pt-4 mt-4 border-t border-slate-200 flex items-center justify-between text-[9px] text-slate-400 tabular-nums">
                          <span>
                            {resolvedAbout.fullName || settings.ownerName} -{' '}
                            {settings.siteTitle}
                          </span>
                          <span>1 / N</span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              <p className="mt-3 text-xs text-slate-500 dark:text-slate-400 text-center">
                {ps.previewFooterNote}
              </p>
            </div>
          </div>

          {/* RIGHT COLUMN: Independently Scrollable Sticky Settings Inspector */}
          <aside
            aria-label="PDF Export Settings"
            className="lg:col-span-5 lg:sticky lg:top-20 lg:max-h-[calc(100vh-6rem)] lg:overflow-y-auto lg:pr-1 space-y-5"
          >
            {/* 1. Document Language & Paper Size */}
            <section className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <h2 className="font-serif text-base font-bold text-slate-900 dark:text-white">
                  {ps.paperSizeTitle}
                </h2>

                <div className="flex items-center gap-2">
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    {ps.docLanguageLabel}:
                  </span>
                  <div className="inline-flex p-0.5 rounded-lg bg-slate-200/80 dark:bg-slate-800">
                    {(['id', 'en'] as PortfolioLanguage[]).map((lang) => (
                      <button
                        key={lang}
                        type="button"
                        onClick={() =>
                          setOptions((prev) => ({ ...prev, language: lang }))
                        }
                        className={`px-2.5 py-1 rounded-md text-xs font-mono font-semibold transition-colors cursor-pointer ${
                          options.language === lang
                            ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-sm'
                            : 'text-slate-600 dark:text-slate-400'
                        }`}
                      >
                        {lang.toUpperCase()}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {PAPER_ORDER.map((sizeId) => {
                  const spec = PDF_PAPER_SPECS[sizeId];
                  const active = options.paperSize === sizeId;
                  return (
                    <button
                      key={sizeId}
                      type="button"
                      onClick={() =>
                        setOptions((prev) => ({ ...prev, paperSize: sizeId }))
                      }
                      className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                        active
                          ? 'border-teal-600 dark:border-teal-500 bg-white dark:bg-slate-950 shadow-sm'
                          : 'border-slate-200 dark:border-slate-800 bg-white/60 dark:bg-slate-950/40 hover:border-slate-300 dark:hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-xs sm:text-sm text-slate-900 dark:text-white">
                          {spec.label}
                        </span>
                        <span className="font-mono text-[11px] text-teal-600 dark:text-teal-400 tabular-nums">
                          {spec.widthMm} × {spec.heightMm}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-1">
                        {uiLanguage === 'id' ? spec.regionNoteId : spec.regionNoteEn}
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  {ps.orientationTitle}
                </span>
                <div className="inline-flex p-1 rounded-xl bg-slate-200/70 dark:bg-slate-800">
                  {(['portrait', 'landscape'] as PdfOrientation[]).map((ori) => (
                    <button
                      key={ori}
                      type="button"
                      onClick={() =>
                        setOptions((prev) => ({ ...prev, orientation: ori }))
                      }
                      className={`px-3 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                        options.orientation === ori
                          ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-sm font-semibold'
                          : 'text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      {ori === 'portrait' ? ps.portraitLabel : ps.landscapeLabel}
                    </button>
                  ))}
                </div>
              </div>
            </section>

            {/* 2. Template Format Mode */}
            <section className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 space-y-3">
              <h2 className="font-serif text-base font-bold text-slate-900 dark:text-white">
                {ps.templateTitle}
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {TEMPLATE_ORDER.map((tpl) => {
                  const active = options.template === tpl;
                  const meta = ps.templates[tpl];
                  return (
                    <button
                      key={tpl}
                      type="button"
                      onClick={() => applyTemplatePreset(tpl)}
                      className={`p-3 rounded-xl border text-left transition-all cursor-pointer space-y-1 ${
                        active
                          ? 'border-teal-600 dark:border-teal-500 bg-white dark:bg-slate-950 shadow-sm'
                          : 'border-slate-200 dark:border-slate-800 bg-white/60 dark:bg-slate-950/40 hover:border-slate-300 dark:hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-xs text-slate-900 dark:text-white">
                          {meta.name}
                        </span>
                        {active && (
                          <Check className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400 shrink-0" />
                        )}
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                        {meta.desc}
                      </p>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* 3. Flexible Content & Per-Item Checklists */}
            <section className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 space-y-3">
              <div className="space-y-0.5">
                <h2 className="font-serif text-base font-bold text-slate-900 dark:text-white">
                  {ps.sectionsTitle}
                </h2>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  {ps.sectionsSubtitle}
                </p>
              </div>

              <div className="divide-y divide-slate-200/80 dark:divide-slate-800 text-xs sm:text-sm">
                {/* Summary */}
                <label className="py-2.5 flex items-center justify-between gap-3 cursor-pointer">
                  <span className="flex items-center gap-3">
                    <input
                      type="checkbox"
                      checked={options.sections.summary}
                      onChange={() => toggleSection('summary')}
                      className="w-4 h-4 rounded accent-teal-600 cursor-pointer"
                    />
                    <span className="font-medium">{ps.sectionLabels.summary}</span>
                  </span>
                </label>

                {/* Certificates + Flexible Per-Item Picker */}
                <div className="py-2.5 space-y-1">
                  <label className="flex items-center justify-between gap-3 cursor-pointer">
                    <span className="flex items-center gap-3">
                      <input
                        type="checkbox"
                        checked={options.sections.certificates}
                        onChange={() => toggleSection('certificates')}
                        className="w-4 h-4 rounded accent-teal-600 cursor-pointer"
                      />
                      <span className="font-medium">
                        {ps.sectionLabels.certificates}
                      </span>
                    </span>
                    <span className="font-mono text-xs text-slate-500 tabular-nums">
                      {selectedCerts.length} / {allPublishedCerts.length}
                    </span>
                  </label>
                  {options.sections.certificates && (
                    <FlexibleItemChecklist
                      items={certChecklistRows}
                      selectedIds={options.selectedItemIds?.certificates}
                      onChangeSelectedIds={(ids) =>
                        updateSelectedIds('certificates', ids)
                      }
                      searchQuery={itemSearch.certificates}
                      onSearchChange={(q) =>
                        setItemSearch((prev) => ({ ...prev, certificates: q }))
                      }
                      isExpanded={expandedPickers.certificates}
                      onToggleExpand={() =>
                        setExpandedPickers((prev) => ({
                          ...prev,
                          certificates: !prev.certificates,
                        }))
                      }
                      labels={pickerLabels}
                    />
                  )}
                </div>

                {/* Projects + Full Detail + Flexible Per-Item Picker */}
                <div className="py-2.5 space-y-1.5">
                  <label className="flex items-center justify-between gap-3 cursor-pointer">
                    <span className="flex items-center gap-3">
                      <input
                        type="checkbox"
                        checked={options.sections.projects}
                        onChange={() => toggleSection('projects')}
                        className="w-4 h-4 rounded accent-teal-600 cursor-pointer"
                      />
                      <span className="font-medium">{ps.sectionLabels.projects}</span>
                    </span>
                    <span className="font-mono text-xs text-slate-500 tabular-nums">
                      {selectedProjects.length} / {allPublishedProjects.length}
                    </span>
                  </label>
                  {options.sections.projects && (
                    <>
                      <label className="pl-7 flex items-center gap-2.5 text-xs text-slate-600 dark:text-slate-400 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={options.sections.projectFullDetail}
                          onChange={() => toggleSection('projectFullDetail')}
                          className="w-3.5 h-3.5 rounded accent-teal-600 cursor-pointer"
                        />
                        <span>{ps.sectionLabels.projectFullDetail}</span>
                      </label>
                      <FlexibleItemChecklist
                        items={projectChecklistRows}
                        selectedIds={options.selectedItemIds?.projects}
                        onChangeSelectedIds={(ids) =>
                          updateSelectedIds('projects', ids)
                        }
                        searchQuery={itemSearch.projects}
                        onSearchChange={(q) =>
                          setItemSearch((prev) => ({ ...prev, projects: q }))
                        }
                        isExpanded={expandedPickers.projects}
                        onToggleExpand={() =>
                          setExpandedPickers((prev) => ({
                            ...prev,
                            projects: !prev.projects,
                          }))
                        }
                        labels={pickerLabels}
                      />
                    </>
                  )}
                </div>

                {/* Education + Flexible Per-Item Picker */}
                <div className="py-2.5 space-y-1">
                  <label className="flex items-center justify-between gap-3 cursor-pointer">
                    <span className="flex items-center gap-3">
                      <input
                        type="checkbox"
                        checked={options.sections.education}
                        onChange={() => toggleSection('education')}
                        className="w-4 h-4 rounded accent-teal-600 cursor-pointer"
                      />
                      <span className="font-medium">{ps.sectionLabels.education}</span>
                    </span>
                    <span className="font-mono text-xs text-slate-500 tabular-nums">
                      {selectedEdu.length} / {allPublishedEdu.length}
                    </span>
                  </label>
                  {options.sections.education && (
                    <FlexibleItemChecklist
                      items={eduChecklistRows}
                      selectedIds={options.selectedItemIds?.education}
                      onChangeSelectedIds={(ids) =>
                        updateSelectedIds('education', ids)
                      }
                      searchQuery={itemSearch.education}
                      onSearchChange={(q) =>
                        setItemSearch((prev) => ({ ...prev, education: q }))
                      }
                      isExpanded={expandedPickers.education}
                      onToggleExpand={() =>
                        setExpandedPickers((prev) => ({
                          ...prev,
                          education: !prev.education,
                        }))
                      }
                      labels={pickerLabels}
                    />
                  )}
                </div>

                {/* Technologies + Level Toggle + Flexible Per-Item Picker */}
                <div className="py-2.5 space-y-1.5">
                  <label className="flex items-center justify-between gap-3 cursor-pointer">
                    <span className="flex items-center gap-3">
                      <input
                        type="checkbox"
                        checked={options.sections.technologies}
                        onChange={() => toggleSection('technologies')}
                        className="w-4 h-4 rounded accent-teal-600 cursor-pointer"
                      />
                      <span className="font-medium">
                        {ps.sectionLabels.technologies}
                      </span>
                    </span>
                    <span className="font-mono text-xs text-slate-500 tabular-nums">
                      {selectedTech.length} / {allPublishedTech.length}
                    </span>
                  </label>
                  {options.sections.technologies && (
                    <>
                      <label className="pl-7 flex items-center gap-2.5 text-xs text-slate-600 dark:text-slate-400 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={options.sections.techShowLevel}
                          onChange={() => toggleSection('techShowLevel')}
                          className="w-3.5 h-3.5 rounded accent-teal-600 cursor-pointer"
                        />
                        <span>{ps.sectionLabels.techShowLevel}</span>
                      </label>
                      <FlexibleItemChecklist
                        items={techChecklistRows}
                        selectedIds={options.selectedItemIds?.technologies}
                        onChangeSelectedIds={(ids) =>
                          updateSelectedIds('technologies', ids)
                        }
                        searchQuery={itemSearch.technologies}
                        onSearchChange={(q) =>
                          setItemSearch((prev) => ({ ...prev, technologies: q }))
                        }
                        isExpanded={expandedPickers.technologies}
                        onToggleExpand={() =>
                          setExpandedPickers((prev) => ({
                            ...prev,
                            technologies: !prev.technologies,
                          }))
                        }
                        labels={pickerLabels}
                      />
                    </>
                  )}
                </div>

                {/* Clients & Process */}
                <label className="py-2.5 flex items-center justify-between gap-3 cursor-pointer">
                  <span className="flex items-center gap-3">
                    <input
                      type="checkbox"
                      checked={options.sections.clientsAndProcess}
                      onChange={() => toggleSection('clientsAndProcess')}
                      className="w-4 h-4 rounded accent-teal-600 cursor-pointer"
                    />
                    <span className="font-medium">
                      {ps.sectionLabels.clientsAndProcess}
                    </span>
                  </span>
                </label>

                {/* Page Numbers */}
                <label className="py-2.5 flex items-center justify-between gap-3 cursor-pointer">
                  <span className="flex items-center gap-3">
                    <input
                      type="checkbox"
                      checked={options.sections.pageNumbers}
                      onChange={() => toggleSection('pageNumbers')}
                      className="w-4 h-4 rounded accent-teal-600 cursor-pointer"
                    />
                    <span className="font-medium">{ps.sectionLabels.pageNumbers}</span>
                  </span>
                </label>
              </div>
            </section>

            {/* 4. ATS Compliance Format Checklist */}
            <section className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 space-y-3.5">
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-0.5">
                  <h2 className="font-serif text-base font-bold text-slate-900 dark:text-white">
                    {ps.atsChecklistTitle}
                  </h2>
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    {ps.atsChecklistSubtitle}
                  </p>
                </div>
                <div className="font-mono text-xs font-semibold tabular-nums shrink-0 text-teal-700 dark:text-teal-300">
                  {atsPassedCount} / {ATS_KEYS.length}
                </div>
              </div>

              <div
                className={`p-3 rounded-xl border text-xs flex items-center justify-between gap-3 ${
                  atsPassedCount === ATS_KEYS.length
                    ? 'border-teal-500/30 bg-teal-500/10 text-teal-800 dark:text-teal-200'
                    : 'border-amber-500/30 bg-amber-500/10 text-amber-800 dark:text-amber-200'
                }`}
              >
                <div className="flex items-center gap-2">
                  {atsPassedCount === ATS_KEYS.length ? (
                    <ShieldCheck className="w-4 h-4 shrink-0" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                  )}
                  <span>
                    {atsPassedCount === ATS_KEYS.length
                      ? ps.atsAllClear
                      : ps.atsPartialWarning}
                  </span>
                </div>
                {atsPassedCount < ATS_KEYS.length && (
                  <button
                    type="button"
                    onClick={() => applyTemplatePreset('ats')}
                    className="font-semibold underline shrink-0 cursor-pointer"
                  >
                    {ps.presetAtsBtn}
                  </button>
                )}
              </div>

              <div className="divide-y divide-slate-200/80 dark:divide-slate-800">
                {ATS_KEYS.map((key) => {
                  const checked = options.atsChecklist[key];
                  const item = ps.atsChecks[key];
                  return (
                    <label
                      key={key}
                      className="py-2.5 first:pt-1 last:pb-1 flex items-start gap-3 cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleAtsRule(key)}
                        className="mt-0.5 w-4 h-4 rounded accent-teal-600 cursor-pointer shrink-0"
                      />
                      <div className="space-y-0.5">
                        <div className="text-xs font-medium text-slate-900 dark:text-white">
                          {item.label}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          {item.help}
                        </div>
                      </div>
                    </label>
                  );
                })}
              </div>
            </section>

            {/* 5. Typography, Margins & Accent Controls */}
            <section className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 space-y-3.5">
              <h2 className="font-serif text-base font-bold text-slate-900 dark:text-white">
                {ps.typographyTitle}
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="pdf-font-select"
                    className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                  >
                    {ps.fontLabel}
                  </label>
                  <select
                    id="pdf-font-select"
                    value={options.fontFamily}
                    onChange={(e) =>
                      setOptions((prev) => ({
                        ...prev,
                        fontFamily: e.target.value as PdfFontFamily,
                      }))
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs text-slate-900 dark:text-white"
                  >
                    <option value="helvetica">{ps.fontOptions.helvetica}</option>
                    <option value="times">{ps.fontOptions.times}</option>
                    <option value="courier">{ps.fontOptions.courier}</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="pdf-margin-select"
                    className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                  >
                    {ps.marginLabel}
                  </label>
                  <select
                    id="pdf-margin-select"
                    value={options.marginPreset}
                    onChange={(e) =>
                      setOptions((prev) => ({
                        ...prev,
                        marginPreset: e.target.value as PdfMarginPreset,
                      }))
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs text-slate-900 dark:text-white"
                  >
                    <option value="narrow">{ps.marginOptions.narrow}</option>
                    <option value="standard">{ps.marginOptions.standard}</option>
                    <option value="wide">{ps.marginOptions.wide}</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="pdf-density-select"
                    className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                  >
                    {ps.densityLabel}
                  </label>
                  <select
                    id="pdf-density-select"
                    value={options.densityPreset}
                    onChange={(e) =>
                      setOptions((prev) => ({
                        ...prev,
                        densityPreset: e.target.value as PdfDensityPreset,
                      }))
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs text-slate-900 dark:text-white"
                  >
                    <option value="compact">{ps.densityOptions.compact}</option>
                    <option value="standard">{ps.densityOptions.standard}</option>
                    <option value="comfortable">{ps.densityOptions.comfortable}</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="pdf-accent-select"
                    className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                  >
                    {ps.accentLabel}
                  </label>
                  <select
                    id="pdf-accent-select"
                    value={options.accentPreset}
                    onChange={(e) =>
                      setOptions((prev) => ({
                        ...prev,
                        accentPreset: e.target.value as PdfAccentPreset,
                      }))
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs text-slate-900 dark:text-white"
                  >
                    <option value="monochrome">{ps.accentOptions.monochrome}</option>
                    <option value="teal">{ps.accentOptions.teal}</option>
                    <option value="navy">{ps.accentOptions.navy}</option>
                  </select>
                </div>
              </div>
            </section>
          </aside>
        </div>
      </main>
    </div>
  );
};
