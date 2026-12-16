/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo } from 'react';
import { ArrowUpRight, Award, FileDown, GraduationCap } from 'lucide-react';
import { TRANSLATIONS } from '../../config/i18n';
import { useContent } from '../../context/ContentContext';
import { usePreferences } from '../../context/PreferencesContext';
import { generatePortfolioPdf } from '../../lib/pdfGenerator';
import { ResilientImage } from '../ui/ResilientImage';

interface StudioPanelProps {
  onOpenPdfPage?: () => void;
}

export const StudioPanel: React.FC<StudioPanelProps> = ({ onOpenPdfPage }) => {
  const { settings, about, technologies, education, projects, certificates } =
    useContent();
  const { language } = usePreferences();
  const t = TRANSLATIONS[language];

  const publishedTech = useMemo(
    () =>
      technologies
        .filter((item) => item.isPublished)
        .sort((a, b) => (a.order ?? 99) - (b.order ?? 99)),
    [technologies]
  );

  const publishedEdu = useMemo(
    () =>
      education
        .filter((item) => item.isPublished)
        .sort((a, b) => (a.order ?? 99) - (b.order ?? 99)),
    [education]
  );

  const publishedCerts = useMemo(
    () =>
      certificates
        .filter((item) => item.isPublished)
        .sort((a, b) => (a.order ?? 99) - (b.order ?? 99)),
    [certificates]
  );

  const handleDownloadPdf = () => {
    if (onOpenPdfPage) {
      onOpenPdfPage();
      return;
    }
    generatePortfolioPdf({
      language,
      settings,
      about,
      technologies,
      education,
      projects,
      certificates,
    });
  };

  return (
    <div className="space-y-10">
      {/* Hero Bio Split */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
        <div className="md:col-span-8 space-y-4">
          <div className="text-xs uppercase font-mono tracking-widest text-teal-600 dark:text-teal-400 font-semibold">
            {t.sections.tentangKicker}
          </div>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white leading-tight">
            {about.headline ||
              'Architecting spatial worlds, procedural mechanics and tactile digital products.'}
          </h1>
          <div className="text-slate-600 dark:text-slate-300 leading-relaxed text-sm sm:text-base space-y-3 whitespace-pre-line">
            {about.bio}
          </div>

          {/* Action CTAs */}
          <div className="pt-2 flex items-center gap-3 flex-wrap">
            <button
              type="button"
              onClick={handleDownloadPdf}
              className="px-4 py-2.5 bg-slate-900 dark:bg-white text-white dark:text-slate-950 text-xs font-semibold rounded-xl hover:bg-slate-800 dark:hover:bg-slate-200 transition-colors flex items-center gap-2 shadow-sm cursor-pointer"
            >
              <FileDown className="w-4 h-4" />
              <span>{t.actions.generatePdf}</span>
            </button>

            {about.socialLinks.email && (
              <a
                href={`mailto:${about.socialLinks.email}`}
                className="px-4 py-2.5 bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 text-xs font-semibold rounded-xl hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors flex items-center gap-2"
              >
                <span>{t.sections.tentangEmailCta}</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </a>
            )}
          </div>
        </div>

        {/* Profile Avatar Card with Fallback */}
        <div className="md:col-span-4 flex flex-col items-center sm:items-start">
          <div className="w-full aspect-square max-w-[280px] rounded-3xl overflow-hidden bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-lg relative group">
            <ResilientImage
              src={about.avatarUrl}
              alt={about.fullName}
              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
              fallbackTitle={about.fullName}
              fallbackSubtitle="Studio Master"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-transparent flex items-end p-4 pointer-events-none">
              <div>
                <div className="text-white font-serif font-bold text-base">
                  {about.fullName}
                </div>
                <div className="text-slate-300 text-xs">{settings.tagline}</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Technologies Summary */}
      {publishedTech.length > 0 && (
        <div className="pt-6 border-t border-slate-200 dark:border-slate-800 space-y-4">
          <div>
            <div className="text-xs uppercase font-mono tracking-widest text-teal-600 dark:text-teal-400 font-semibold">
              {t.sections.teknologiKicker}
            </div>
            <h2 className="font-serif text-xl font-bold tracking-tight text-slate-900 dark:text-white">
              {t.sections.teknologiTitle}
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {publishedTech.map((tech) => (
              <div
                key={tech.id}
                className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-800 space-y-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-sm text-slate-900 dark:text-white">
                    {tech.name}
                  </span>
                  <span className="text-[11px] font-mono text-teal-600 dark:text-teal-400">
                    {tech.category} · {tech.level}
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
      )}

      {/* Education Timeline */}
      {publishedEdu.length > 0 && (
        <div className="pt-6 border-t border-slate-200 dark:border-slate-800 space-y-4">
          <div>
            <div className="text-xs uppercase font-mono tracking-widest text-teal-600 dark:text-teal-400 font-semibold">
              {t.sections.pendidikanKicker}
            </div>
            <h2 className="font-serif text-xl font-bold tracking-tight text-slate-900 dark:text-white">
              {t.sections.pendidikanTitle}
            </h2>
          </div>

          <div className="space-y-3">
            {publishedEdu.map((edu) => (
              <div
                key={edu.id}
                className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-800 space-y-1"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 font-semibold text-sm text-slate-900 dark:text-white">
                    <GraduationCap className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                    <span>{edu.institution}</span>
                  </div>
                  <span className="text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                    {edu.startYear} – {edu.endYear}
                  </span>
                </div>
                <div className="text-xs text-slate-700 dark:text-slate-300 font-medium">
                  {edu.degree}
                  {edu.fieldOfStudy ? ` · ${edu.fieldOfStudy}` : ''}
                </div>
                {edu.highlights && (
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    {edu.highlights}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Certificates */}
      {publishedCerts.length > 0 && (
        <div className="pt-6 border-t border-slate-200 dark:border-slate-800 space-y-4">
          <div>
            <div className="text-xs uppercase font-mono tracking-widest text-teal-600 dark:text-teal-400 font-semibold">
              {t.sections.sertifikatKicker}
            </div>
            <h2 className="font-serif text-xl font-bold tracking-tight text-slate-900 dark:text-white">
              {t.sections.sertifikatTitle}
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {publishedCerts.map((cert) => (
              <div
                key={cert.id}
                className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-800 space-y-1.5"
              >
                <div className="flex items-center justify-between text-[11px] font-mono text-slate-500 dark:text-slate-400">
                  <span className="flex items-center gap-1 text-teal-600 dark:text-teal-400 font-semibold">
                    <Award className="w-3.5 h-3.5" />
                    <span>{cert.category || 'Credential'}</span>
                  </span>
                  <span className="tabular-nums">{cert.issueDate}</span>
                </div>
                <div className="font-semibold text-sm text-slate-900 dark:text-white">
                  {cert.title}
                </div>
                <div className="text-xs text-slate-600 dark:text-slate-400">
                  {cert.issuer}
                  {cert.credentialId ? ` · ID: ${cert.credentialId}` : ''}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Creative Process Steps */}
      {about.processSteps && about.processSteps.length > 0 && (
        <div className="pt-6 border-t border-slate-200 dark:border-slate-800 space-y-5">
          <div>
            <div className="text-xs uppercase font-mono tracking-widest text-teal-600 dark:text-teal-400 font-semibold">
              Methodology
            </div>
            <h2 className="font-serif text-xl font-bold tracking-tight text-slate-900 dark:text-white">
              {t.sections.tentangProcessTitle}
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {about.processSteps.map((step, idx) => (
              <div
                key={step.id || idx}
                className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-800 space-y-2.5 transition-all hover:border-teal-500/40"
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

      {/* Selected Collaborators & Clients */}
      {about.clients && about.clients.length > 0 && (
        <div className="pt-6 border-t border-slate-200 dark:border-slate-800 space-y-2">
          <div className="text-xs uppercase font-mono tracking-widest text-slate-500 dark:text-slate-400 font-semibold">
            {t.sections.tentangClientsTitle}
          </div>
          <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
            {about.clients.join('  ·  ')}
          </p>
        </div>
      )}
    </div>
  );
};
