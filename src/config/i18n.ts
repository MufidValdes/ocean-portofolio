/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { PortfolioLanguage } from '../types/content';

export type ClassicSectionId =
  | 'tentang'
  | 'teknologi'
  | 'pendidikan'
  | 'proyek'
  | 'sertifikat'
  | 'kontak';

export interface LiveLanguageOption {
  code: string;
  name: string;
}

// 75+ languages supported for real-time speech-to-speech translation
export const LIVE_TRANSLATE_LANGUAGES: LiveLanguageOption[] = [
  { code: 'en', name: 'English' },
  { code: 'id', name: 'Indonesian (Bahasa Indonesia)' },
  { code: 'es', name: 'Spanish (Español)' },
  { code: 'fr', name: 'French (Français)' },
  { code: 'de', name: 'German (Deutsch)' },
  { code: 'ja', name: 'Japanese (日本語)' },
  { code: 'ko', name: 'Korean (한국어)' },
  { code: 'zh', name: 'Chinese Mandarin (中文)' },
  { code: 'ar', name: 'Arabic (العربية)' },
  { code: 'pt', name: 'Portuguese (Português)' },
  { code: 'it', name: 'Italian (Italiano)' },
  { code: 'nl', name: 'Dutch (Nederlands)' },
  { code: 'ru', name: 'Russian (Русский)' },
  { code: 'tr', name: 'Turkish (Türkçe)' },
  { code: 'vi', name: 'Vietnamese (Tiếng Việt)' },
  { code: 'th', name: 'Thai (ไทย)' },
  { code: 'ms', name: 'Malay (Bahasa Melayu)' },
  { code: 'hi', name: 'Hindi (हिन्दी)' },
  { code: 'bn', name: 'Bengali (বাংলা)' },
  { code: 'ur', name: 'Urdu (اردو)' },
  { code: 'ta', name: 'Tamil (தமிழ்)' },
  { code: 'te', name: 'Telugu (తెలుగు)' },
  { code: 'mr', name: 'Marathi (मराठी)' },
  { code: 'gu', name: 'Gujarati (ગુજરાતી)' },
  { code: 'kn', name: 'Kannada (ಕನ್ನಡ)' },
  { code: 'ml', name: 'Malayalam (മലയാളം)' },
  { code: 'pa', name: 'Punjabi (ਪੰਜਾਬੀ)' },
  { code: 'pl', name: 'Polish (Polski)' },
  { code: 'uk', name: 'Ukrainian (Українська)' },
  { code: 'cs', name: 'Czech (Čeština)' },
  { code: 'sk', name: 'Slovak (Slovenčina)' },
  { code: 'ro', name: 'Romanian (Română)' },
  { code: 'hu', name: 'Hungarian (Magyar)' },
  { code: 'el', name: 'Greek (Ελληνικά)' },
  { code: 'sv', name: 'Swedish (Svenska)' },
  { code: 'no', name: 'Norwegian (Norsk)' },
  { code: 'da', name: 'Danish (Dansk)' },
  { code: 'fi', name: 'Finnish (Suomi)' },
  { code: 'is', name: 'Icelandic (Íslenska)' },
  { code: 'he', name: 'Hebrew (עברית)' },
  { code: 'fa', name: 'Persian (فارسی)' },
  { code: 'sw', name: 'Swahili (Kiswahili)' },
  { code: 'af', name: 'Afrikaans' },
  { code: 'am', name: 'Amharic (አማርኛ)' },
  { code: 'zu', name: 'Zulu (isiZulu)' },
  { code: 'tl', name: 'Filipino / Tagalog' },
  { code: 'jv', name: 'Javanese (Basa Jawa)' },
  { code: 'su', name: 'Sundanese (Basa Sunda)' },
  { code: 'km', name: 'Khmer (ភាសាខ្មែរ)' },
  { code: 'lo', name: 'Lao (ລາວ)' },
  { code: 'my', name: 'Burmese (မြန်မာ)' },
  { code: 'ne', name: 'Nepali (नेपाली)' },
  { code: 'si', name: 'Sinhala (සිංහල)' },
  { code: 'bg', name: 'Bulgarian (Български)' },
  { code: 'hr', name: 'Croatian (Hrvatski)' },
  { code: 'sr', name: 'Serbian (Српски)' },
  { code: 'sl', name: 'Slovenian (Slovenščina)' },
  { code: 'lt', name: 'Lithuanian (Lietuvių)' },
  { code: 'lv', name: 'Latvian (Latviešu)' },
  { code: 'et', name: 'Estonian (Eesti)' },
  { code: 'ca', name: 'Catalan (Català)' },
  { code: 'eu', name: 'Basque (Euskara)' },
  { code: 'gl', name: 'Galician (Galego)' },
  { code: 'ga', name: 'Irish (Gaeilge)' },
  { code: 'cy', name: 'Welsh (Cymraeg)' },
  { code: 'sq', name: 'Albanian (Shqip)' },
  { code: 'mk', name: 'Macedonian (Македонски)' },
  { code: 'bs', name: 'Bosnian (Bosanski)' },
  { code: 'ka', name: 'Georgian (ქართული)' },
  { code: 'hy', name: 'Armenian (Հայերեն)' },
  { code: 'az', name: 'Azerbaijani (Azərbaycan)' },
  { code: 'kk', name: 'Kazakh (Қазақ)' },
  { code: 'uz', name: 'Uzbek (Oʻzbek)' },
  { code: 'mn', name: 'Mongolian (Монгол)' },
  { code: 'yue', name: 'Cantonese (廣東話)' },
];

export const LIVE_TRANSLATE_VOICES = [
  { id: '', labelId: 'Ikuti Suara Pembicara (Mirror)', labelEn: 'Mirror Speaker Voice' },
  { id: 'Zephyr', labelId: 'Zephyr (Jernih & Netral)', labelEn: 'Zephyr (Clear & Neutral)' },
  { id: 'Kore', labelId: 'Kore (Hangat & Artikulasi)', labelEn: 'Kore (Warm & Articulate)' },
  { id: 'Puck', labelId: 'Puck (Energik & Cepat)', labelEn: 'Puck (Energetic & Crisp)' },
  { id: 'Charon', labelId: 'Charon (Dalam & Tenang)', labelEn: 'Charon (Deep & Calm)' },
  { id: 'Fenrir', labelId: 'Fenrir (Tegas & Berwibawa)', labelEn: 'Fenrir (Resonant & Steady)' },
];

export const TRANSLATIONS: Record<
  PortfolioLanguage,
  {
    nav: Record<ClassicSectionId, string>;
    actions: {
      oceanMode: string;
      classicMode: string;
      generatePdf: string;
      generatingPdf: string;
      liveTranslate: string;
      admin: string;
      askAi: string;
      closeGuide: string;
      themeSystem: string;
      themeLight: string;
      themeDark: string;
      viewMore: string;
      showLess: string;
      readMoreBio: string;
      showLessBio: string;
    };
    sections: {
      tentangKicker: string;
      tentangProcessTitle: string;
      tentangClientsTitle: string;
      tentangEmailCta: string;
      teknologiKicker: string;
      teknologiTitle: string;
      teknologiSubtitle: string;
      pendidikanKicker: string;
      pendidikanTitle: string;
      pendidikanSubtitle: string;
      proyekKicker: string;
      proyekTitle: string;
      proyekSubtitle: string;
      proyekAll: string;
      proyekViewCase: string;
      proyekEmpty: string;
      proyekGalleryTitle: string;
      sertifikatKicker: string;
      sertifikatTitle: string;
      sertifikatSubtitle: string;
      sertifikatCredentialId: string;
      sertifikatVerify: string;
      kontakKicker: string;
      kontakTitle: string;
      kontakSubtitle: string;
      kontakChannels: string;
      kontakFormTitle: string;
      kontakName: string;
      kontakEmail: string;
      kontakMessage: string;
      kontakSend: string;
      kontakSending: string;
      kontakSentTitle: string;
      kontakSentBody: string;
      kontakSendAnother: string;
      kontakMissing: string;
    };
    metrics: {
      projects: string;
      technologies: string;
      certificates: string;
      clients: string;
    };
    assistant: {
      title: string;
      welcomeTitle: string;
      welcomeBody: string;
      suggestedTitle: string;
      placeholder: string;
      askBtn: string;
      thinking: string;
      retry: string;
      sailPrefix: string;
      jumpPrefix: string;
      starters: string[];
    };
    liveTranslate: {
      title: string;
      subtitle: string;
      targetLangLabel: string;
      voiceLabel: string;
      startBtn: string;
      stopBtn: string;
      connecting: string;
      listening: string;
      idle: string;
      inputTranscriptTitle: string;
      outputTranscriptTitle: string;
      emptyTranscript: string;
      micHint: string;
    };
    oceanHud: {
      subtitle: string;
      vesselDocked: string;
      explore: string;
      sailingHelp: string;
      showDock: string;
      hideDock: string;
      docked: string;
      sailing: string;
    };
    pdfStudio: {
      pageTitle: string;
      pageSubtitle: string;
      backToPortfolio: string;
      downloadBtn: string;
      downloadingBtn: string;
      resetDefaults: string;
      presetAtsBtn: string;
      presetEditorialBtn: string;
      presetCompleteBtn: string;
      tabLayoutPreview: string;
      tabRenderedPdf: string;
      refreshRenderedPdf: string;
      renderingPdf: string;
      docLanguageLabel: string;
      paperSizeTitle: string;
      orientationTitle: string;
      portraitLabel: string;
      landscapeLabel: string;
      templateTitle: string;
      templates: {
        ats: { name: string; desc: string };
        editorial: { name: string; desc: string };
        compact: { name: string; desc: string };
        portfolio: { name: string; desc: string };
      };
      typographyTitle: string;
      fontLabel: string;
      fontOptions: { helvetica: string; times: string; courier: string };
      marginLabel: string;
      marginOptions: { narrow: string; standard: string; wide: string };
      densityLabel: string;
      densityOptions: { compact: string; standard: string; comfortable: string };
      accentLabel: string;
      accentOptions: { monochrome: string; teal: string; navy: string };
      atsChecklistTitle: string;
      atsChecklistSubtitle: string;
      atsChecks: {
        singleColumnOrder: { label: string; help: string };
        standardSystemFont: { label: string; help: string };
        excludeProfilePhoto: { label: string; help: string };
        standardSectionHeadings: { label: string; help: string };
        plainContactHeader: { label: string; help: string };
        asciiBulletsAndDates: { label: string; help: string };
        noDecorativeGraphics: { label: string; help: string };
      };
      atsReadinessLabel: string;
      atsAllClear: string;
      atsPartialWarning: string;
      sectionsTitle: string;
      sectionsSubtitle: string;
      sectionLabels: {
        summary: string;
        technologies: string;
        techShowLevel: string;
        education: string;
        projects: string;
        projectFullDetail: string;
        certificates: string;
        clientsAndProcess: string;
        pageNumbers: string;
      };
      previewHeading: string;
      previewFooterNote: string;
      downloadedToast: string;
      selectAll: string;
      clearAll: string;
      searchItemsPlaceholder: string;
      selectedSuffix: string;
      noMatchingItems: string;
      noneSelectedNote: string;
      chooseItemsLabel: string;
      collapseItemsLabel: string;
    };
  }
> = {
  id: {
    nav: {
      tentang: 'Tentang',
      teknologi: 'Teknologi',
      pendidikan: 'Pendidikan',
      proyek: 'Proyek',
      sertifikat: 'Sertifikat',
      kontak: 'Kontak',
    },
    actions: {
      oceanMode: '3D Ocean',
      classicMode: 'Mode Klasik',
      generatePdf: 'Unduh PDF',
      generatingPdf: 'Menyusun PDF...',
      liveTranslate: 'Live Translate',
      admin: 'Admin',
      askAi: 'Tanya AI',
      closeGuide: 'Tutup AI',
      themeSystem: 'Sistem',
      themeLight: 'Terang',
      themeDark: 'Gelap',
      viewMore: 'Lihat Selengkapnya',
      showLess: 'Tampilkan Lebih Sedikit',
      readMoreBio: 'Baca Profil Lengkap',
      showLessBio: 'Ringkas Profil',
    },
    sections: {
      tentangKicker: 'Tentang & Profil',
      tentangProcessTitle: 'Metodologi Kerja',
      tentangClientsTitle: 'Klien & Kolaborasi Terpilih',
      tentangEmailCta: 'Kirim Email Langsung',
      teknologiKicker: 'Teknologi & Keahlian',
      teknologiTitle: 'Arsitektur Teknis & Stack',
      teknologiSubtitle:
        'Perangkat inti, mesin grafis 3D, infrastruktur cloud, dan AI multimodal yang digunakan dalam produksi.',
      pendidikanKicker: 'Pendidikan & Riset',
      pendidikanTitle: 'Latar Belakang Akademik',
      pendidikanSubtitle:
        'Fondasi ilmu komputer, grafika interaktif, dan program spesialisasi rekayasa perangkat lunak.',
      proyekKicker: 'Karya Terpilih',
      proyekTitle: 'Proyek & Studi Kasus',
      proyekSubtitle:
        'Eksplorasi web spasial, sistem interaktif real-time, dan arsitektur digital.',
      proyekAll: 'Semua',
      proyekViewCase: 'Lihat Studi Kasus',
      proyekEmpty: 'Belum ada proyek terpublikasi pada kategori ini.',
      proyekGalleryTitle: 'Artefak Visual Tambahan',
      sertifikatKicker: 'Kredensial & Lisensi',
      sertifikatTitle: 'Sertifikat Profesional',
      sertifikatSubtitle:
        'Validasi kompetensi resmi di bidang arsitektur cloud, AI generatif, WebGL, dan aksesibilitas.',
      sertifikatCredentialId: 'ID Kredensial',
      sertifikatVerify: 'Verifikasi',
      kontakKicker: 'Hubungi Saya',
      kontakTitle: 'Mulai Diskusi atau Kolaborasi',
      kontakSubtitle:
        'Terbuka untuk proyek kreatif, konsultasi arsitektur 3D web, rekayasa sistem cloud, maupun peran kepemimpinan teknis.',
      kontakChannels: 'Kanal Terhubung',
      kontakFormTitle: 'Formulir Pesan Langsung',
      kontakName: 'Nama Lengkap',
      kontakEmail: 'Alamat Email',
      kontakMessage: 'Pesan atau Ringkasan Proyek',
      kontakSend: 'Kirim Pesan',
      kontakSending: 'Mengirim...',
      kontakSentTitle: 'Pesan Terkirim',
      kontakSentBody:
        'Terima kasih telah menghubungi. Pesan Anda telah masuk ke dasbor studio dan akan segera dibalas.',
      kontakSendAnother: 'Kirim Pesan Lain',
      kontakMissing: 'Mohon lengkapi nama, email, dan pesan terlebih dahulu.',
    },
    metrics: {
      projects: 'Proyek Terbit',
      technologies: 'Teknologi Inti',
      certificates: 'Sertifikat',
      clients: 'Mitra & Studio',
    },
    assistant: {
      title: 'Asisten Portofolio',
      welcomeTitle: 'Selamat datang · Welcome',
      welcomeBody:
        'Tanyakan apa saja mengenai profil, teknologi, riwayat pendidikan, proyek, sertifikat, atau cara menghubungi—saya siap mengarahkan Anda.',
      suggestedTitle: 'Pertanyaan cepat',
      placeholder: 'Tanya apa saja dalam ID atau EN...',
      askBtn: 'Kirim',
      thinking: 'Menyusun jawaban...',
      retry: 'Coba Lagi',
      sailPrefix: 'Berlayar ke',
      jumpPrefix: 'Buka bagian',
      starters: [
        'Apa saja teknologi inti dan keahlian utama di portofolio ini?',
        'Ceritakan riwayat pendidikan dan sertifikat yang dimiliki.',
        'Proyek 3D atau interaktif apa saja yang paling menonjol?',
        'Bagaimana cara menghubungi untuk diskusi proyek?',
      ],
    },
    liveTranslate: {
      title: 'Penerjemah Suara Real-Time',
      subtitle: 'Terjemahan suara ke suara berlatensi rendah (70+ bahasa)',
      targetLangLabel: 'Terjemahkan ke Bahasa',
      voiceLabel: 'Karakter Suara Output',
      startBtn: 'Mulai Mikrofon',
      stopBtn: 'Hentikan Sesi',
      connecting: 'Menghubungkan sesi suara...',
      listening: 'Mendengarkan & menerjemahkan langsung...',
      idle: 'Pilih bahasa target lalu tekan Mulai Mikrofon untuk berbicara.',
      inputTranscriptTitle: 'Ucapan Anda (Sumber)',
      outputTranscriptTitle: 'Hasil Terjemahan (Audio & Teks)',
      emptyTranscript: 'Transkrip langsung akan muncul di sini saat Anda berbicara.',
      micHint: 'Audio dikirim pada 16kHz PCM dan diputar pada 24kHz PCM secara langsung.',
    },
    oceanHud: {
      subtitle: 'Berlayar ke 4 pulau atau navigasi cepat di bawah',
      vesselDocked: 'Kapal Bersandar',
      explore: 'Jelajahi',
      sailingHelp: 'Panduan Berlayar',
      showDock: 'Tampilkan Dok Navigasi',
      hideDock: 'Sembunyikan Dok',
      docked: 'Sandar',
      sailing: 'Menuju',
    },
    pdfStudio: {
      pageTitle: 'Pusat Unduh PDF & Format ATS',
      pageSubtitle:
        'Atur ukuran kertas, standar kompatibilitas ATS, tipografi, margin, dan bagian portofolio sebelum mengunduh.',
      backToPortfolio: 'Kembali ke Portofolio',
      downloadBtn: 'Unduh PDF Sekarang',
      downloadingBtn: 'Membuat PDF...',
      resetDefaults: 'Reset Default ATS',
      presetAtsBtn: 'Preset ATS Ketat',
      presetEditorialBtn: 'Preset Editorial + Foto',
      presetCompleteBtn: 'Dossier Lengkap',
      tabLayoutPreview: 'Pratinjau Tata Letak',
      tabRenderedPdf: 'Pratinjau PDF Hasil Render',
      refreshRenderedPdf: 'Perbarui Render PDF',
      renderingPdf: 'Merender dokumen PDF...',
      docLanguageLabel: 'Bahasa Isi Dokumen PDF',
      paperSizeTitle: 'Ukuran & Orientasi Kertas',
      orientationTitle: 'Orientasi Halaman',
      portraitLabel: 'Potret (Tegak)',
      landscapeLabel: 'Lanskap (Mendatar)',
      templateTitle: 'Mode Format Dokumen',
      templates: {
        ats: {
          name: 'ATS Standard (Recruiter Ready)',
          desc: 'Urutan 1-kolom linear, teks monokrom kontras tinggi, bebas elemen dekoratif yang membingungkan parser ATS.',
        },
        editorial: {
          name: 'Executive Editorial',
          desc: 'Tipografi serif-sans seimbang dengan aksen halus dan opsi foto profil resmi.',
        },
        compact: {
          name: 'Compact 1-Halaman CV',
          desc: 'Margin efisien dan jarak padat untuk merangkum poin inti secara ringkas.',
        },
        portfolio: {
          name: 'Dossier Portofolio Lengkap',
          desc: 'Menyertakan studi kasus proyek penuh, daftar klien, serta metodologi kerja.',
        },
      },
      typographyTitle: 'Tipografi, Margin & Skala',
      fontLabel: 'Jenis Huruf (Font)',
      fontOptions: {
        helvetica: 'Helvetica / Sans-Serif (Aman ATS)',
        times: 'Times / Editorial Serif',
        courier: 'Courier / Monospace',
      },
      marginLabel: 'Lebar Margin',
      marginOptions: {
        narrow: 'Sempit (12 mm)',
        standard: 'Standar (18 mm)',
        wide: 'Lebar (24 mm)',
      },
      densityLabel: 'Kepadatan Teks',
      densityOptions: {
        compact: 'Padat (8.5 pt)',
        standard: 'Standar (9.3 pt)',
        comfortable: 'Lega (10 pt)',
      },
      accentLabel: 'Warna Aksen',
      accentOptions: {
        monochrome: 'Hitam Monokrom',
        teal: 'Teal Studio',
        navy: 'Biru Navy',
      },
      atsChecklistTitle: 'Checklist Kepatuhan Format ATS',
      atsChecklistSubtitle:
        'Setiap opsi di bawah langsung mengubah struktur PDF yang dihasilkan agar lolos pemindaian Applicant Tracking System.',
      atsChecks: {
        singleColumnOrder: {
          label: 'Urutan Baca 1-Kolom Linear',
          help: 'Mencegah teks meloncat atau teracak saat diekstrak mesin ATS.',
        },
        standardSystemFont: {
          label: 'Font Standar Sistem (Helvetica / Times)',
          help: 'Menghindari masalah glyph atau karakter tidak terbaca di parser PDF.',
        },
        excludeProfilePhoto: {
          label: 'Tanpa Foto Profil di Dokumen',
          help: 'Standar CV ATS global melarang gambar tertanam agar lolos penyaringan otomatis.',
        },
        standardSectionHeadings: {
          label: 'Judul Bagian Standar Rekrutmen',
          help: 'Menggunakan istilah baku seperti Ringkasan Profesional, Keahlian Teknis, Pendidikan, Proyek.',
        },
        plainContactHeader: {
          label: 'Header Kontak Teks Polos (Pemisah "|")',
          help: 'Email, situs web, GitHub, dan LinkedIn ditulis sebagai teks yang langsung dapat diindeks.',
        },
        asciiBulletsAndDates: {
          label: 'Poin & Tanggal ASCII Konsisten',
          help: 'Menggunakan tanda hubung (-) dan rentang tahun standar yang akurat dibaca OCR.',
        },
        noDecorativeGraphics: {
          label: 'Tanpa Grafik Warna atau Ikon Dekoratif',
          help: 'Menggunakan garis horizontal tipis dan teks hitam pekat berstandar vektor.',
        },
      },
      atsReadinessLabel: 'Checklist ATS Terpenuhi',
      atsAllClear: 'Dokumen memenuhi seluruh standar struktur ATS.',
      atsPartialWarning: 'Sebagian aturan ATS dinonaktifkan untuk kebutuhan visual.',
      sectionsTitle: 'Checklist Bagian Konten',
      sectionsSubtitle: 'Pilih bagian mana saja yang ingin dimasukkan ke dalam PDF.',
      sectionLabels: {
        summary: 'Ringkasan Profil & Bio',
        technologies: 'Teknologi & Keahlian Teknis',
        techShowLevel: 'Tampilkan level kemahiran (Core / Advanced)',
        education: 'Riwayat Pendidikan',
        projects: 'Proyek & Studi Kasus',
        projectFullDetail: 'Sertakan deskripsi penuh studi kasus proyek',
        certificates: 'Sertifikat & Kredensial',
        clientsAndProcess: 'Daftar Klien & Metodologi Kerja',
        pageNumbers: 'Nomor Halaman & Footer Dokumen',
      },
      previewHeading: 'Pratinjau Dokumen Real-Time',
      previewFooterNote: 'Semua teks PDF dihasilkan secara vektor dan dapat diseleksi.',
      downloadedToast: 'File PDF berhasil disusun dan diunduh:',
      selectAll: 'Pilih Semua',
      clearAll: 'Hapus Semua',
      searchItemsPlaceholder: 'Cari nama, kategori, atau penerbit...',
      selectedSuffix: 'terpilih',
      noMatchingItems: 'Tidak ada item yang cocok dengan pencarian.',
      noneSelectedNote: 'Belum ada item dipilih pada bagian ini.',
      chooseItemsLabel: 'Pilih item',
      collapseItemsLabel: 'Tutup daftar',
    },
  },
  en: {
    nav: {
      tentang: 'About',
      teknologi: 'Tech Stack',
      pendidikan: 'Education',
      proyek: 'Projects',
      sertifikat: 'Certificates',
      kontak: 'Contact',
    },
    actions: {
      oceanMode: '3D Ocean',
      classicMode: 'Classic UI',
      generatePdf: 'Generate PDF',
      generatingPdf: 'Building PDF...',
      liveTranslate: 'Live Translate',
      admin: 'Admin',
      askAi: 'Ask AI',
      closeGuide: 'Close AI',
      themeSystem: 'System',
      themeLight: 'Light',
      themeDark: 'Dark',
      viewMore: 'View More',
      showLess: 'Show Less',
      readMoreBio: 'Read Full Bio',
      showLessBio: 'Show Less',
    },
    sections: {
      tentangKicker: 'About & Profile',
      tentangProcessTitle: 'Creative Methodology',
      tentangClientsTitle: 'Selected Collaborators & Studios',
      tentangEmailCta: 'Direct Email Inquiry',
      teknologiKicker: 'Technology & Engineering',
      teknologiTitle: 'Technical Stack & Systems',
      teknologiSubtitle:
        'Core languages, 3D rendering engines, cloud infrastructure, and multimodal AI tools used in production.',
      pendidikanKicker: 'Education & Research',
      pendidikanTitle: 'Academic Background',
      pendidikanSubtitle:
        'Foundations in computer science, interactive graphics, and specialized engineering residencies.',
      proyekKicker: 'Selected Works',
      proyekTitle: 'Projects & Case Studies',
      proyekSubtitle:
        'Spatial web architectures, real-time interactive worlds, and curated digital craft.',
      proyekAll: 'All',
      proyekViewCase: 'View Case Study',
      proyekEmpty: 'No published projects match this filter yet.',
      proyekGalleryTitle: 'Additional Visual Artifacts',
      sertifikatKicker: 'Credentials & Licenses',
      sertifikatTitle: 'Professional Certificates',
      sertifikatSubtitle:
        'Verified credentials across cloud architecture, generative AI, WebGL graphics, and design systems.',
      sertifikatCredentialId: 'Credential ID',
      sertifikatVerify: 'Verify',
      kontakKicker: 'Get in Touch',
      kontakTitle: 'Start a Conversation',
      kontakSubtitle:
        'Open to spatial web commissions, technical architecture leadership, and interactive product collaborations.',
      kontakChannels: 'Direct Channels',
      kontakFormTitle: 'Direct Dispatch Form',
      kontakName: 'Your Name',
      kontakEmail: 'Email Address',
      kontakMessage: 'Message or Project Brief',
      kontakSend: 'Send Message',
      kontakSending: 'Sending...',
      kontakSentTitle: 'Message Sent',
      kontakSentBody:
        'Thank you for reaching out. Your note has been delivered to the studio desk.',
      kontakSendAnother: 'Send Another Message',
      kontakMissing: 'Please complete your name, email, and message before sending.',
    },
    metrics: {
      projects: 'Published Works',
      technologies: 'Core Technologies',
      certificates: 'Credentials',
      clients: 'Partner Studios',
    },
    assistant: {
      title: 'Portfolio Assistant',
      welcomeTitle: 'Welcome · Selamat datang',
      welcomeBody:
        'Ask me anything about skills, education, projects, certificates, or how to connect—and jump straight to any section or island.',
      suggestedTitle: 'Quick prompts',
      placeholder: 'Ask anything in English or Indonesian...',
      askBtn: 'Send',
      thinking: 'Drafting response...',
      retry: 'Retry',
      sailPrefix: 'Sail to',
      jumpPrefix: 'Jump to',
      starters: [
        'What technologies and core frameworks are highlighted here?',
        'Summarize the academic education and certifications.',
        'Which 3D and interactive projects stand out most?',
        'How can I reach out for collaboration?',
      ],
    },
    liveTranslate: {
      title: 'Live Speech Translator',
      subtitle: 'Low-latency speech-to-speech interpretation across 70+ languages',
      targetLangLabel: 'Translate Into Language',
      voiceLabel: 'Output Voice Style',
      startBtn: 'Start Microphone',
      stopBtn: 'Stop Session',
      connecting: 'Connecting voice session...',
      listening: 'Listening & translating in real time...',
      idle: 'Pick a target language and press Start Microphone to speak.',
      inputTranscriptTitle: 'Your Speech (Source)',
      outputTranscriptTitle: 'Translated Output (Audio & Text)',
      emptyTranscript: 'Live transcripts will appear here as you speak.',
      micHint: 'Captures 16kHz PCM audio and plays back 24kHz PCM seamlessly.',
    },
    oceanHud: {
      subtitle: 'Sail to 4 islands or fast-travel below',
      vesselDocked: 'Vessel Docked',
      explore: 'Explore',
      sailingHelp: 'Sailing Instructions',
      showDock: 'Show Navigation Dock',
      hideDock: 'Hide Dock',
      docked: 'Docked',
      sailing: 'Sailing',
    },
    pdfStudio: {
      pageTitle: 'PDF Export & ATS Format Studio',
      pageSubtitle:
        'Configure paper dimensions, ATS parser checklist, typography, margins, and sections before downloading.',
      backToPortfolio: 'Back to Portfolio',
      downloadBtn: 'Download PDF',
      downloadingBtn: 'Building PDF...',
      resetDefaults: 'Reset ATS Default',
      presetAtsBtn: 'Strict ATS Preset',
      presetEditorialBtn: 'Editorial + Photo',
      presetCompleteBtn: 'Full Dossier',
      tabLayoutPreview: 'Live Layout Preview',
      tabRenderedPdf: 'Rendered PDF Document',
      refreshRenderedPdf: 'Refresh Rendered PDF',
      renderingPdf: 'Rendering PDF file...',
      docLanguageLabel: 'PDF Document Language',
      paperSizeTitle: 'Paper Size & Orientation',
      orientationTitle: 'Page Orientation',
      portraitLabel: 'Portrait',
      landscapeLabel: 'Landscape',
      templateTitle: 'Document Template Style',
      templates: {
        ats: {
          name: 'ATS Standard (Recruiter Ready)',
          desc: 'Strict single-column reading order, monochrome contrast, zero decorative blocks that confuse ATS parsers.',
        },
        editorial: {
          name: 'Executive Editorial',
          desc: 'Balanced serif-sans hierarchy with subtle accent rule and optional formal portrait.',
        },
        compact: {
          name: 'Compact 1-Page CV',
          desc: 'Tight margins and condensed spacing tailored for concise resume screening.',
        },
        portfolio: {
          name: 'Complete Portfolio Dossier',
          desc: 'Includes full project case study narratives, client roster, and creative methodology.',
        },
      },
      typographyTitle: 'Typography, Margins & Scale',
      fontLabel: 'Typeface Family',
      fontOptions: {
        helvetica: 'Helvetica / Sans-Serif (ATS Safe)',
        times: 'Times / Editorial Serif',
        courier: 'Courier / Monospace',
      },
      marginLabel: 'Page Margins',
      marginOptions: {
        narrow: 'Narrow (12 mm)',
        standard: 'Standard (18 mm)',
        wide: 'Wide (24 mm)',
      },
      densityLabel: 'Type Scale',
      densityOptions: {
        compact: 'Compact (8.5 pt)',
        standard: 'Standard (9.3 pt)',
        comfortable: 'Comfortable (10 pt)',
      },
      accentLabel: 'Accent Palette',
      accentOptions: {
        monochrome: 'Strict Monochrome',
        teal: 'Studio Teal',
        navy: 'Executive Navy',
      },
      atsChecklistTitle: 'ATS Format Compliance Checklist',
      atsChecklistSubtitle:
        'Every toggle directly enforces structural rules in the generated PDF for clean Applicant Tracking System parsing.',
      atsChecks: {
        singleColumnOrder: {
          label: 'Single-Column Linear Reading Order',
          help: 'Prevents scrambled text extraction when parsed by automated recruiting software.',
        },
        standardSystemFont: {
          label: 'Standard System Font (Helvetica / Times)',
          help: 'Prevents custom glyph encoding errors across legacy ATS engines.',
        },
        excludeProfilePhoto: {
          label: 'Exclude Profile Photo',
          help: 'Follows global ATS standards by omitting embedded raster images.',
        },
        standardSectionHeadings: {
          label: 'Standard Recruitment Headings',
          help: 'Uses canonical labels like Summary, Technical Skills, Education, Selected Projects.',
        },
        plainContactHeader: {
          label: 'Plain Text Contact Header ("|" Delimiter)',
          help: 'Keeps email, website, GitHub, and LinkedIn cleanly indexable on top lines.',
        },
        asciiBulletsAndDates: {
          label: 'Consistent ASCII Hyphens & Year Dates',
          help: 'Ensures OCR and resume extractors parse dates and bullet lists cleanly.',
        },
        noDecorativeGraphics: {
          label: 'Zero Decorative Colors or Graphics',
          help: 'Renders crisp vector text and simple horizontal rules on white paper.',
        },
      },
      atsReadinessLabel: 'ATS Rules Active',
      atsAllClear: 'All ATS structural formatting rules are active.',
      atsPartialWarning: 'Some ATS rules are relaxed for visual styling.',
      sectionsTitle: 'Content Section Checklist',
      sectionsSubtitle: 'Choose exactly which portfolio sections appear in the downloaded PDF.',
      sectionLabels: {
        summary: 'Profile Summary & Bio',
        technologies: 'Technical Stack & Skills',
        techShowLevel: 'Include proficiency tags (Core / Advanced)',
        education: 'Academic Education',
        projects: 'Projects & Case Studies',
        projectFullDetail: 'Include full case-study descriptions',
        certificates: 'Certificates & Credentials',
        clientsAndProcess: 'Client Roster & Methodology',
        pageNumbers: 'Page Numbers & Footer Attribution',
      },
      previewHeading: 'Real-Time Document Preview',
      previewFooterNote: 'Vector-text PDF with selectable and searchable characters.',
      downloadedToast: 'PDF successfully built and downloaded:',
      selectAll: 'Select All',
      clearAll: 'Clear All',
      searchItemsPlaceholder: 'Filter by title, issuer, or category...',
      selectedSuffix: 'selected',
      noMatchingItems: 'No items match your search filter.',
      noneSelectedNote: 'No items are currently selected in this section.',
      chooseItemsLabel: 'Pick items',
      collapseItemsLabel: 'Hide items',
    },
  },
};
