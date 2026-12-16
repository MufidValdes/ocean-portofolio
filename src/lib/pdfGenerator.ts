/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { jsPDF } from 'jspdf';
import {
  AboutProfile,
  CertificateItem,
  EducationItem,
  PortfolioLanguage,
  ProjectItem,
  SiteSettings,
  TechnologyItem,
} from '../types/content';

export type PdfPaperSize = 'a4' | 'letter' | 'legal' | 'f4' | 'b5';
export type PdfOrientation = 'portrait' | 'landscape';
export type PdfTemplateStyle = 'ats' | 'editorial' | 'compact' | 'portfolio';
export type PdfFontFamily = 'helvetica' | 'times' | 'courier';
export type PdfMarginPreset = 'narrow' | 'standard' | 'wide';
export type PdfDensityPreset = 'compact' | 'standard' | 'comfortable';
export type PdfAccentPreset = 'monochrome' | 'teal' | 'navy';

export interface PdfPaperSpec {
  id: PdfPaperSize;
  label: string;
  widthMm: number;
  heightMm: number;
  regionNoteId: string;
  regionNoteEn: string;
}

export const PDF_PAPER_SPECS: Record<PdfPaperSize, PdfPaperSpec> = {
  a4: {
    id: 'a4',
    label: 'A4',
    widthMm: 210,
    heightMm: 297,
    regionNoteId: 'Standar Internasional & Indonesia',
    regionNoteEn: 'International & ISO Standard',
  },
  letter: {
    id: 'letter',
    label: 'US Letter',
    widthMm: 215.9,
    heightMm: 279.4,
    regionNoteId: 'Standar Amerika Utara & Global Tech',
    regionNoteEn: 'North America & Global Tech',
  },
  legal: {
    id: 'legal',
    label: 'Legal',
    widthMm: 215.9,
    heightMm: 355.6,
    regionNoteId: 'Dokumen Resmi & Dossier Panjang',
    regionNoteEn: 'Extended Legal & Formal Dossier',
  },
  f4: {
    id: 'f4',
    label: 'F4 / Folio',
    widthMm: 215,
    heightMm: 330,
    regionNoteId: 'Standar Administrasi Indonesia',
    regionNoteEn: 'Indonesian Administrative Standard',
  },
  b5: {
    id: 'b5',
    label: 'B5 JIS',
    widthMm: 182,
    heightMm: 257,
    regionNoteId: 'Ringkas & Mudah Dibaca di Tablet',
    regionNoteEn: 'Compact Editorial Booklet',
  },
};

export interface PdfAtsChecklist {
  singleColumnOrder: boolean;
  standardSystemFont: boolean;
  excludeProfilePhoto: boolean;
  standardSectionHeadings: boolean;
  plainContactHeader: boolean;
  asciiBulletsAndDates: boolean;
  noDecorativeGraphics: boolean;
}

export interface PdfSectionToggles {
  summary: boolean;
  technologies: boolean;
  techShowLevel: boolean;
  education: boolean;
  projects: boolean;
  projectFullDetail: boolean;
  certificates: boolean;
  clientsAndProcess: boolean;
  pageNumbers: boolean;
}

export interface PdfSelectedItemIds {
  technologies: string[] | null;
  education: string[] | null;
  projects: string[] | null;
  certificates: string[] | null;
}

export interface PdfExportOptions {
  language: PortfolioLanguage;
  paperSize: PdfPaperSize;
  orientation: PdfOrientation;
  template: PdfTemplateStyle;
  fontFamily: PdfFontFamily;
  marginPreset: PdfMarginPreset;
  densityPreset: PdfDensityPreset;
  accentPreset: PdfAccentPreset;
  atsChecklist: PdfAtsChecklist;
  sections: PdfSectionToggles;
  selectedItemIds?: PdfSelectedItemIds;
}

export const DEFAULT_SELECTED_ITEM_IDS: PdfSelectedItemIds = {
  technologies: null,
  education: null,
  projects: null,
  certificates: null,
};

export const DEFAULT_ATS_OPTIONS: PdfExportOptions = {
  language: 'id',
  paperSize: 'a4',
  orientation: 'portrait',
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
    summary: true,
    technologies: true,
    techShowLevel: true,
    education: true,
    projects: true,
    projectFullDetail: false,
    certificates: true,
    clientsAndProcess: false,
    pageNumbers: true,
  },
  selectedItemIds: DEFAULT_SELECTED_ITEM_IDS,
};

export function filterSelectedItems<
  T extends { id: string; isPublished: boolean; order?: number },
>(items: T[], selectedIds: string[] | null | undefined): T[] {
  const published = items
    .filter((item) => item.isPublished)
    .sort((a, b) => (a.order ?? 99) - (b.order ?? 99));
  if (selectedIds === null || selectedIds === undefined) {
    return published;
  }
  const allowed = new Set(selectedIds);
  return published.filter((item) => allowed.has(item.id));
}

export interface PdfExportPayload {
  settings: SiteSettings;
  about: AboutProfile;
  technologies: TechnologyItem[];
  education: EducationItem[];
  projects: ProjectItem[];
  certificates: CertificateItem[];
}

export interface GeneratedPdfResult {
  doc: jsPDF;
  blob: Blob;
  filename: string;
  pageCount: number;
}

async function loadImageAsDataUrl(url: string): Promise<string | null> {
  if (!url) return null;
  try {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    const loaded = await new Promise<HTMLImageElement | null>((resolve) => {
      const timer = window.setTimeout(() => resolve(null), 3500);
      img.onload = () => {
        window.clearTimeout(timer);
        resolve(img);
      };
      img.onerror = () => {
        window.clearTimeout(timer);
        resolve(null);
      };
      img.src = url;
    });
    if (!loaded || !loaded.naturalWidth || !loaded.naturalHeight) return null;

    const canvas = document.createElement('canvas');
    const maxDim = 480;
    const scale = Math.min(1, maxDim / Math.max(loaded.naturalWidth, loaded.naturalHeight));
    canvas.width = Math.round(loaded.naturalWidth * scale);
    canvas.height = Math.round(loaded.naturalHeight * scale);
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(loaded, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/jpeg', 0.88);
  } catch {
    return null;
  }
}

function getMarginMm(preset: PdfMarginPreset, template: PdfTemplateStyle): number {
  if (template === 'compact' && preset === 'standard') return 13;
  switch (preset) {
    case 'narrow':
      return 12;
    case 'wide':
      return 24;
    default:
      return 18;
  }
}

function getFontConfig(density: PdfDensityPreset, template: PdfTemplateStyle) {
  const effective = template === 'compact' && density === 'standard' ? 'compact' : density;
  switch (effective) {
    case 'compact':
      return {
        nameSize: 18,
        headlineSize: 9.8,
        sectionSize: 9.5,
        titleSize: 9.4,
        bodySize: 8.5,
        metaSize: 8,
        lineGap: 3.9,
        sectionGap: 3.5,
      };
    case 'comfortable':
      return {
        nameSize: 23,
        headlineSize: 11.5,
        sectionSize: 11,
        titleSize: 10.5,
        bodySize: 10,
        metaSize: 9,
        lineGap: 5,
        sectionGap: 5.5,
      };
    default:
      return {
        nameSize: 21,
        headlineSize: 10.8,
        sectionSize: 10,
        titleSize: 10,
        bodySize: 9.3,
        metaSize: 8.5,
        lineGap: 4.5,
        sectionGap: 4.5,
      };
  }
}

function getAccentRgb(
  accent: PdfAccentPreset,
  atsChecklist: PdfAtsChecklist
): [number, number, number] {
  if (atsChecklist.noDecorativeGraphics || accent === 'monochrome') {
    return [15, 23, 42];
  }
  if (accent === 'navy') {
    return [30, 58, 138];
  }
  return [13, 148, 136];
}

export async function buildPortfolioPdf(
  payload: PdfExportPayload,
  options: PdfExportOptions = DEFAULT_ATS_OPTIONS
): Promise<GeneratedPdfResult> {
  const { settings, about, technologies, education, projects, certificates } = payload;
  const {
    language,
    paperSize,
    orientation,
    template,
    fontFamily,
    marginPreset,
    densityPreset,
    accentPreset,
    atsChecklist,
    sections,
    selectedItemIds,
  } = options;

  const paper = PDF_PAPER_SPECS[paperSize] || PDF_PAPER_SPECS.a4;
  const formatDims: [number, number] = [paper.widthMm, paper.heightMm];

  const doc = new jsPDF({
    orientation,
    unit: 'mm',
    format: formatDims,
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = getMarginMm(marginPreset, template);
  const marginY = Math.max(14, marginX - 1);
  const maxContentWidth = pageWidth - marginX * 2;
  const typo = getFontConfig(densityPreset, template);

  const effectiveFont: PdfFontFamily = atsChecklist.standardSystemFont
    ? fontFamily === 'courier'
      ? 'helvetica'
      : fontFamily
    : fontFamily;

  const accentRgb = getAccentRgb(accentPreset, atsChecklist);
  const isId = language === 'id';
  const bulletChar = atsChecklist.asciiBulletsAndDates ? '-' : '•';

  let y = marginY;

  const checkPageBreak = (neededHeight = 14) => {
    if (y + neededHeight > pageHeight - marginY) {
      doc.addPage();
      y = marginY;
    }
  };

  const drawSectionHeader = (atsTitle: string, editorialTitle: string) => {
    const title = atsChecklist.standardSectionHeadings ? atsTitle : editorialTitle;
    checkPageBreak(15);
    y += typo.sectionGap;
    doc.setFont(effectiveFont, 'bold');
    doc.setFontSize(typo.sectionSize);
    doc.setTextColor(accentRgb[0], accentRgb[1], accentRgb[2]);
    doc.text(title.toUpperCase(), marginX, y);
    y += 2;
    doc.setDrawColor(
      atsChecklist.noDecorativeGraphics ? 100 : 203,
      atsChecklist.noDecorativeGraphics ? 116 : 213,
      atsChecklist.noDecorativeGraphics ? 139 : 225
    );
    doc.setLineWidth(atsChecklist.noDecorativeGraphics ? 0.3 : 0.4);
    doc.line(marginX, y, pageWidth - marginX, y);
    y += 5.2;
  };

  const writeWrapped = (
    text: string,
    fontSize: number,
    color: [number, number, number],
    fontStyle: 'normal' | 'bold' | 'italic' = 'normal',
    lineGap = typo.lineGap,
    widthOverride?: number,
    xOverride?: number
  ) => {
    if (!text) return;
    const xPos = xOverride ?? marginX;
    const width = widthOverride ?? maxContentWidth;
    doc.setFont(effectiveFont, fontStyle);
    doc.setFontSize(fontSize);
    doc.setTextColor(color[0], color[1], color[2]);
    const lines = doc.splitTextToSize(text, width) as string[];
    for (const line of lines) {
      checkPageBreak(lineGap + 2);
      doc.text(line, xPos, y);
      y += lineGap;
    }
  };

  // Optional Portrait Image (skipped if ATS Exclude Photo is active)
  const shouldIncludePhoto =
    !atsChecklist.excludeProfilePhoto &&
    !atsChecklist.noDecorativeGraphics &&
    Boolean(about.avatarUrl);

  let photoDataUrl: string | null = null;
  if (shouldIncludePhoto) {
    photoDataUrl = await loadImageAsDataUrl(about.avatarUrl);
  }

  const headerTextWidth = photoDataUrl ? maxContentWidth - 30 : maxContentWidth;

  if (photoDataUrl) {
    const photoW = 24;
    const photoH = 30;
    doc.addImage(photoDataUrl, 'JPEG', pageWidth - marginX - photoW, y - 4, photoW, photoH);
  }

  // Header: Name & Headline
  const headerStartY = y;
  doc.setFont(effectiveFont, 'bold');
  doc.setFontSize(typo.nameSize);
  doc.setTextColor(15, 23, 42);
  const nameLines = doc.splitTextToSize(
    about.fullName || settings.ownerName,
    headerTextWidth
  ) as string[];
  for (const line of nameLines) {
    doc.text(line, marginX, y);
    y += typo.nameSize * 0.34;
  }

  doc.setFont(effectiveFont, 'normal');
  doc.setFontSize(typo.headlineSize);
  doc.setTextColor(51, 65, 85);
  const headlineLines = doc.splitTextToSize(
    about.headline || settings.tagline,
    headerTextWidth
  ) as string[];
  for (const line of headlineLines) {
    doc.text(line, marginX, y);
    y += typo.lineGap + 0.5;
  }

  // Contact Header
  const contactParts = [
    about.socialLinks.email,
    about.socialLinks.website,
    about.socialLinks.linkedin,
    about.socialLinks.github,
  ].filter(Boolean) as string[];

  if (contactParts.length > 0) {
    y += 1;
    doc.setFont(effectiveFont, 'normal');
    doc.setFontSize(typo.metaSize);
    doc.setTextColor(71, 85, 105);
    const separator = atsChecklist.plainContactHeader ? ' | ' : '  ·  ';
    const contactLine = contactParts.join(separator);
    const wrappedContact = doc.splitTextToSize(contactLine, headerTextWidth) as string[];
    for (const line of wrappedContact) {
      doc.text(line, marginX, y);
      y += typo.lineGap - 0.3;
    }
  }

  if (photoDataUrl && y < headerStartY + 28) {
    y = headerStartY + 28;
  }

  y += 2;
  doc.setDrawColor(accentRgb[0], accentRgb[1], accentRgb[2]);
  doc.setLineWidth(atsChecklist.noDecorativeGraphics ? 0.5 : 0.7);
  doc.line(marginX, y, pageWidth - marginX, y);
  y += 5;

  // 1. Summary / Ringkasan Profil
  if (sections.summary && about.bio) {
    drawSectionHeader(
      isId ? 'Ringkasan Profesional' : 'Professional Summary',
      isId ? 'Ringkasan Profil & Visi' : 'Profile Summary'
    );
    const bioParagraphs = about.bio
      .split('\n\n')
      .map((p) => p.trim())
      .filter(Boolean);
    const maxParagraphs = template === 'compact' ? 1 : bioParagraphs.length;
    for (let i = 0; i < Math.min(maxParagraphs, bioParagraphs.length); i++) {
      writeWrapped(bioParagraphs[i], typo.bodySize, [30, 41, 59], 'normal');
      y += 1.5;
    }
  }

  // Optional Clients & Process Steps
  if (sections.clientsAndProcess) {
    if (about.clients && about.clients.length > 0) {
      checkPageBreak(10);
      doc.setFont(effectiveFont, 'bold');
      doc.setFontSize(typo.metaSize);
      doc.setTextColor(15, 23, 42);
      doc.text(isId ? 'Mitra & Klien Terpilih:' : 'Selected Clients & Studios:', marginX, y);
      y += 4;
      writeWrapped(about.clients.join(', '), typo.bodySize, [51, 65, 85], 'normal');
      y += 1.5;
    }
    if (about.processSteps && about.processSteps.length > 0) {
      drawSectionHeader(
        isId ? 'Metodologi Kerja' : 'Core Methodology',
        isId ? 'Proses & Metodologi Kreatif' : 'Creative Methodology'
      );
      for (const step of about.processSteps) {
        checkPageBreak(10);
        const prefix = `${String(step.stepNumber).padStart(2, '0')}. ${step.title}`;
        writeWrapped(`${bulletChar} ${prefix}: ${step.description}`, typo.bodySize, [51, 65, 85]);
        y += 0.8;
      }
    }
  }

  // 2. Skills / Technologies
  const pubTech = filterSelectedItems(technologies, selectedItemIds?.technologies);

  if (sections.technologies && pubTech.length > 0) {
    drawSectionHeader(
      isId ? 'Keahlian Teknis' : 'Technical Skills',
      isId ? 'Teknologi & Arsitektur Sistem' : 'Technical Stack'
    );
    const grouped = new Map<string, TechnologyItem[]>();
    for (const tech of pubTech) {
      const cat = tech.category || 'General';
      if (!grouped.has(cat)) grouped.set(cat, []);
      grouped.get(cat)!.push(tech);
    }

    for (const [category, items] of grouped.entries()) {
      checkPageBreak(10);
      const itemLabels = items
        .map((t) => (sections.techShowLevel ? `${t.name} (${t.level})` : t.name))
        .join(', ');

      if (atsChecklist.singleColumnOrder) {
        writeWrapped(
          `${category}: ${itemLabels}`,
          typo.bodySize,
          [30, 41, 59],
          'normal',
          typo.lineGap
        );
        y += 1;
      } else {
        doc.setFont(effectiveFont, 'bold');
        doc.setFontSize(typo.titleSize);
        doc.setTextColor(15, 23, 42);
        doc.text(category, marginX, y);
        y += 4.2;
        writeWrapped(itemLabels, typo.bodySize, [51, 65, 85], 'normal');
        y += 1.5;
      }
    }
  }

  // 3. Education
  const pubEdu = filterSelectedItems(education, selectedItemIds?.education);

  if (sections.education && pubEdu.length > 0) {
    drawSectionHeader(
      isId ? 'Pendidikan' : 'Education',
      isId ? 'Riwayat Pendidikan & Akademik' : 'Academic Background'
    );
    for (const edu of pubEdu) {
      checkPageBreak(16);
      doc.setFont(effectiveFont, 'bold');
      doc.setFontSize(typo.titleSize);
      doc.setTextColor(15, 23, 42);
      doc.text(edu.institution, marginX, y);

      doc.setFont(effectiveFont, 'normal');
      doc.setFontSize(typo.metaSize);
      doc.setTextColor(71, 85, 105);
      const period = `${edu.startYear} - ${edu.endYear}`;
      doc.text(period, pageWidth - marginX, y, { align: 'right' });
      y += 4.3;

      const subLine = [edu.degree, edu.fieldOfStudy, edu.location]
        .filter(Boolean)
        .join(' | ');
      writeWrapped(subLine, typo.bodySize, [51, 65, 85], 'italic');

      if (edu.highlights) {
        writeWrapped(`${bulletChar} ${edu.highlights}`, typo.bodySize, [51, 65, 85], 'normal');
      }
      y += 2;
    }
  }

  // 4. Projects / Experience Showcase
  const pubProjects = filterSelectedItems(projects, selectedItemIds?.projects);

  if (sections.projects && pubProjects.length > 0) {
    drawSectionHeader(
      isId ? 'Pengalaman Proyek' : 'Selected Projects',
      isId ? 'Proyek & Studi Kasus Terpilih' : 'Projects & Case Studies'
    );
    const listProjects = template === 'compact' ? pubProjects.slice(0, 4) : pubProjects;
    for (const proj of listProjects) {
      checkPageBreak(16);
      doc.setFont(effectiveFont, 'bold');
      doc.setFontSize(typo.titleSize);
      doc.setTextColor(15, 23, 42);
      doc.text(proj.title, marginX, y);

      doc.setFont(effectiveFont, 'normal');
      doc.setFontSize(typo.metaSize);
      doc.setTextColor(71, 85, 105);
      const rightMeta = [proj.category, String(proj.year)].filter(Boolean).join(' | ');
      doc.text(rightMeta, pageWidth - marginX, y, { align: 'right' });
      y += 4.2;

      if (proj.client) {
        writeWrapped(
          `${isId ? 'Klien / Mitra' : 'Client'}: ${proj.client}`,
          typo.metaSize,
          accentRgb,
          'bold',
          typo.lineGap - 0.3
        );
      }

      const bodyText =
        sections.projectFullDetail && proj.description
          ? proj.description
          : proj.summary;
      writeWrapped(`${bulletChar} ${bodyText}`, typo.bodySize, [30, 41, 59], 'normal');
      y += 2.2;
    }
  }

  // 5. Certifications
  const pubCerts = filterSelectedItems(certificates, selectedItemIds?.certificates);

  if (sections.certificates && pubCerts.length > 0) {
    drawSectionHeader(
      isId ? 'Sertifikasi' : 'Certifications',
      isId ? 'Sertifikat & Kredensial Profesional' : 'Professional Certifications'
    );
    for (const cert of pubCerts) {
      checkPageBreak(12);
      doc.setFont(effectiveFont, 'bold');
      doc.setFontSize(typo.titleSize - 0.3);
      doc.setTextColor(15, 23, 42);
      doc.text(cert.title, marginX, y);

      doc.setFont(effectiveFont, 'normal');
      doc.setFontSize(typo.metaSize);
      doc.setTextColor(71, 85, 105);
      doc.text(cert.issueDate, pageWidth - marginX, y, { align: 'right' });
      y += 4;

      const details = [
        cert.issuer,
        cert.category,
        cert.credentialId ? `ID: ${cert.credentialId}` : '',
      ]
        .filter(Boolean)
        .join(' | ');
      writeWrapped(`${bulletChar} ${details}`, typo.bodySize, [71, 85, 105], 'normal');
      y += 1.6;
    }
  }

  // Page footer numbering
  const totalPages = doc.getNumberOfPages();
  if (sections.pageNumbers) {
    for (let page = 1; page <= totalPages; page++) {
      doc.setPage(page);
      doc.setFont(effectiveFont, 'normal');
      doc.setFontSize(8);
      doc.setTextColor(148, 163, 184);
      const footerLabel = `${about.fullName || settings.ownerName} - ${settings.siteTitle}`;
      doc.text(footerLabel, marginX, pageHeight - 9);
      doc.text(`${page} / ${totalPages}`, pageWidth - marginX, pageHeight - 9, {
        align: 'right',
      });
    }
  }

  const safeSlug = (about.fullName || settings.ownerName || 'portfolio')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
  const filename = `${safeSlug}-${template}-${paperSize}-${language}.pdf`;
  const blob = doc.output('blob');

  return { doc, blob, filename, pageCount: totalPages };
}

export async function generatePortfolioPdf(
  payload: PdfExportPayload & { language?: PortfolioLanguage },
  options?: PdfExportOptions
): Promise<GeneratedPdfResult> {
  const resolvedOptions: PdfExportOptions = options || {
    ...DEFAULT_ATS_OPTIONS,
    language: payload.language || 'id',
  };
  const result = await buildPortfolioPdf(payload, resolvedOptions);
  result.doc.save(result.filename);
  return result;
}
