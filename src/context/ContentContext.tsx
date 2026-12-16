/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import {
  DEFAULT_ABOUT,
  DEFAULT_ARTICLES,
  DEFAULT_CERTIFICATES,
  DEFAULT_EDUCATION,
  DEFAULT_PROJECTS,
  DEFAULT_SETTINGS,
  DEFAULT_TECHNOLOGIES,
} from '../config/defaultData';
import { handleFirestoreError, OperationType } from '../lib/errorHandling';
import { db } from '../lib/firebase';
import {
  AboutProfile,
  ArticleItem,
  CertificateItem,
  ContactMessage,
  EducationItem,
  ProjectItem,
  SiteSettings,
  TechnologyItem,
} from '../types/content';
import { useAuth } from './AuthContext';

interface ContentContextType {
  settings: SiteSettings;
  about: AboutProfile;
  technologies: TechnologyItem[];
  education: EducationItem[];
  certificates: CertificateItem[];
  projects: ProjectItem[];
  articles: ArticleItem[];
  messages: ContactMessage[];
  loading: boolean;
  saveSettings: (newSettings: Partial<SiteSettings>) => Promise<void>;
  saveAbout: (newAbout: Partial<AboutProfile>) => Promise<void>;
  createTechnology: (item: Omit<TechnologyItem, 'id'>) => Promise<string>;
  updateTechnology: (id: string, updates: Partial<TechnologyItem>) => Promise<void>;
  deleteTechnology: (id: string) => Promise<void>;
  createEducation: (item: Omit<EducationItem, 'id'>) => Promise<string>;
  updateEducation: (id: string, updates: Partial<EducationItem>) => Promise<void>;
  deleteEducation: (id: string) => Promise<void>;
  createCertificate: (item: Omit<CertificateItem, 'id'>) => Promise<string>;
  updateCertificate: (id: string, updates: Partial<CertificateItem>) => Promise<void>;
  deleteCertificate: (id: string) => Promise<void>;
  createProject: (project: Omit<ProjectItem, 'id'>) => Promise<string>;
  updateProject: (id: string, updates: Partial<ProjectItem>) => Promise<void>;
  deleteProject: (id: string) => Promise<void>;
  reorderProjects: (orderedProjects: ProjectItem[]) => Promise<void>;
  createArticle: (article: Omit<ArticleItem, 'id'>) => Promise<string>;
  updateArticle: (id: string, updates: Partial<ArticleItem>) => Promise<void>;
  deleteArticle: (id: string) => Promise<void>;
  sendMessage: (msg: { name: string; email: string; message: string }) => Promise<void>;
  markMessageRead: (id: string, isRead: boolean) => Promise<void>;
  deleteMessage: (id: string) => Promise<void>;
}

const ContentContext = createContext<ContentContextType | null>(null);

export function ContentProvider({ children }: { children: React.ReactNode }) {
  const { isAdmin } = useAuth();
  const [settings, setSettings] = useState<SiteSettings>(DEFAULT_SETTINGS);
  const [about, setAbout] = useState<AboutProfile>(DEFAULT_ABOUT);
  const [technologies, setTechnologies] = useState<TechnologyItem[]>(DEFAULT_TECHNOLOGIES);
  const [education, setEducation] = useState<EducationItem[]>(DEFAULT_EDUCATION);
  const [certificates, setCertificates] = useState<CertificateItem[]>(DEFAULT_CERTIFICATES);
  const [projects, setProjects] = useState<ProjectItem[]>(DEFAULT_PROJECTS);
  const [articles, setArticles] = useState<ArticleItem[]>(DEFAULT_ARTICLES);
  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [loading] = useState(false);

  // 1. Settings listener
  useEffect(() => {
    const unsub = onSnapshot(
      doc(db, 'settings', 'general'),
      (snap) => {
        if (snap.exists()) {
          setSettings({ ...DEFAULT_SETTINGS, ...snap.data() } as SiteSettings);
        }
      },
      (err) => {
        console.warn('Settings snapshot note:', err.message);
      }
    );
    return () => unsub();
  }, []);

  // 2. About profile listener
  useEffect(() => {
    const unsub = onSnapshot(
      doc(db, 'about', 'profile'),
      (snap) => {
        if (snap.exists()) {
          const data = snap.data() as Partial<AboutProfile>;
          const normalizedAvatar =
            !data.avatarUrl ||
            data.avatarUrl.includes('photo-1534528741775-53994a69daeb')
              ? DEFAULT_ABOUT.avatarUrl
              : data.avatarUrl;
          setAbout({
            ...DEFAULT_ABOUT,
            ...data,
            avatarUrl: normalizedAvatar,
          } as AboutProfile);
        }
      },
      (err) => {
        console.warn('About snapshot note:', err.message);
      }
    );
    return () => unsub();
  }, []);

  // 3. Technologies listener
  useEffect(() => {
    const unsub = onSnapshot(
      collection(db, 'technologies'),
      (snap) => {
        if (!snap.empty) {
          const list: TechnologyItem[] = [];
          snap.forEach((d) => {
            list.push({ id: d.id, ...d.data() } as TechnologyItem);
          });
          list.sort((a, b) => (a.order ?? 99) - (b.order ?? 99));
          setTechnologies(list);
        }
      },
      (err) => {
        console.warn('Technologies snapshot note:', err.message);
      }
    );
    return () => unsub();
  }, []);

  // 4. Education listener
  useEffect(() => {
    const unsub = onSnapshot(
      collection(db, 'education'),
      (snap) => {
        if (!snap.empty) {
          const list: EducationItem[] = [];
          snap.forEach((d) => {
            list.push({ id: d.id, ...d.data() } as EducationItem);
          });
          list.sort((a, b) => (a.order ?? 99) - (b.order ?? 99));
          setEducation(list);
        }
      },
      (err) => {
        console.warn('Education snapshot note:', err.message);
      }
    );
    return () => unsub();
  }, []);

  // 5. Certificates listener
  useEffect(() => {
    const unsub = onSnapshot(
      collection(db, 'certificates'),
      (snap) => {
        if (!snap.empty) {
          const list: CertificateItem[] = [];
          snap.forEach((d) => {
            list.push({ id: d.id, ...d.data() } as CertificateItem);
          });
          list.sort((a, b) => (a.order ?? 99) - (b.order ?? 99));
          setCertificates(list);
        }
      },
      (err) => {
        console.warn('Certificates snapshot note:', err.message);
      }
    );
    return () => unsub();
  }, []);

  // 6. Projects listener
  useEffect(() => {
    const unsub = onSnapshot(
      collection(db, 'projects'),
      (snap) => {
        if (!snap.empty) {
          const list: ProjectItem[] = [];
          snap.forEach((d) => {
            list.push({ id: d.id, ...d.data() } as ProjectItem);
          });
          list.sort((a, b) => (a.order ?? 99) - (b.order ?? 99));
          setProjects(list);
        }
      },
      (err) => {
        console.warn('Projects snapshot note:', err.message);
      }
    );
    return () => unsub();
  }, []);

  // 7. Articles listener
  useEffect(() => {
    const unsub = onSnapshot(
      collection(db, 'articles'),
      (snap) => {
        if (!snap.empty) {
          const list: ArticleItem[] = [];
          snap.forEach((d) => {
            list.push({ id: d.id, ...d.data() } as ArticleItem);
          });
          list.sort((a, b) => (b.publishedAt || '').localeCompare(a.publishedAt || ''));
          setArticles(list);
        }
      },
      (err) => {
        console.warn('Articles snapshot note:', err.message);
      }
    );
    return () => unsub();
  }, []);

  // 8. Messages listener (admin only)
  useEffect(() => {
    if (!isAdmin) {
      setMessages([]);
      return;
    }
    const unsub = onSnapshot(
      collection(db, 'messages'),
      (snap) => {
        const list: ContactMessage[] = [];
        snap.forEach((d) => {
          list.push({ id: d.id, ...d.data() } as ContactMessage);
        });
        list.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
        setMessages(list);
      },
      (err) => {
        console.warn('Messages snapshot note:', err.message);
      }
    );
    return () => unsub();
  }, [isAdmin]);

  // Settings & About
  const saveSettings = async (newSettings: Partial<SiteSettings>) => {
    const merged = { ...settings, ...newSettings, updatedAt: new Date().toISOString() };
    setSettings(merged);
    const path = 'settings/general';
    try {
      await setDoc(doc(db, 'settings', 'general'), merged, { merge: true });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path);
    }
  };

  const saveAbout = async (newAbout: Partial<AboutProfile>) => {
    const merged = { ...about, ...newAbout, updatedAt: new Date().toISOString() };
    setAbout(merged);
    const path = 'about/profile';
    try {
      await setDoc(doc(db, 'about', 'profile'), merged, { merge: true });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path);
    }
  };

  // Technologies CRUD
  const createTechnology = async (item: Omit<TechnologyItem, 'id'>): Promise<string> => {
    const payload = {
      ...item,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    try {
      const docRef = await addDoc(collection(db, 'technologies'), payload);
      setTechnologies((prev) => [...prev, { id: docRef.id, ...payload }]);
      return docRef.id;
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'technologies');
    }
  };

  const updateTechnology = async (id: string, updates: Partial<TechnologyItem>) => {
    const payload = { ...updates, updatedAt: new Date().toISOString() };
    setTechnologies((prev) => prev.map((t) => (t.id === id ? { ...t, ...payload } : t)));
    try {
      await setDoc(doc(db, 'technologies', id), { ...technologies.find((t) => t.id === id), ...payload }, { merge: true });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `technologies/${id}`);
    }
  };

  const deleteTechnology = async (id: string) => {
    setTechnologies((prev) => prev.filter((t) => t.id !== id));
    try {
      await deleteDoc(doc(db, 'technologies', id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `technologies/${id}`);
    }
  };

  // Education CRUD
  const createEducation = async (item: Omit<EducationItem, 'id'>): Promise<string> => {
    const payload = {
      ...item,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    try {
      const docRef = await addDoc(collection(db, 'education'), payload);
      setEducation((prev) => [...prev, { id: docRef.id, ...payload }]);
      return docRef.id;
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'education');
    }
  };

  const updateEducation = async (id: string, updates: Partial<EducationItem>) => {
    const payload = { ...updates, updatedAt: new Date().toISOString() };
    setEducation((prev) => prev.map((e) => (e.id === id ? { ...e, ...payload } : e)));
    try {
      await setDoc(doc(db, 'education', id), { ...education.find((e) => e.id === id), ...payload }, { merge: true });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `education/${id}`);
    }
  };

  const deleteEducation = async (id: string) => {
    setEducation((prev) => prev.filter((e) => e.id !== id));
    try {
      await deleteDoc(doc(db, 'education', id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `education/${id}`);
    }
  };

  // Certificates CRUD
  const createCertificate = async (item: Omit<CertificateItem, 'id'>): Promise<string> => {
    const payload = {
      ...item,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    try {
      const docRef = await addDoc(collection(db, 'certificates'), payload);
      setCertificates((prev) => [...prev, { id: docRef.id, ...payload }]);
      return docRef.id;
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'certificates');
    }
  };

  const updateCertificate = async (id: string, updates: Partial<CertificateItem>) => {
    const payload = { ...updates, updatedAt: new Date().toISOString() };
    setCertificates((prev) => prev.map((c) => (c.id === id ? { ...c, ...payload } : c)));
    try {
      await setDoc(doc(db, 'certificates', id), { ...certificates.find((c) => c.id === id), ...payload }, { merge: true });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `certificates/${id}`);
    }
  };

  const deleteCertificate = async (id: string) => {
    setCertificates((prev) => prev.filter((c) => c.id !== id));
    try {
      await deleteDoc(doc(db, 'certificates', id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `certificates/${id}`);
    }
  };

  // Projects CRUD
  const createProject = async (project: Omit<ProjectItem, 'id'>): Promise<string> => {
    const payload = {
      ...project,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    try {
      const docRef = await addDoc(collection(db, 'projects'), payload);
      setProjects((prev) => [...prev, { id: docRef.id, ...payload }]);
      return docRef.id;
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'projects');
    }
  };

  const updateProject = async (id: string, updates: Partial<ProjectItem>) => {
    const payload = { ...updates, updatedAt: new Date().toISOString() };
    setProjects((prev) =>
      prev.map((p) => (p.id === id ? { ...p, ...payload } : p))
    );
    try {
      await updateDoc(doc(db, 'projects', id), payload);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `projects/${id}`);
    }
  };

  const deleteProject = async (id: string) => {
    setProjects((prev) => prev.filter((p) => p.id !== id));
    try {
      await deleteDoc(doc(db, 'projects', id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `projects/${id}`);
    }
  };

  const reorderProjects = async (orderedProjects: ProjectItem[]) => {
    setProjects(orderedProjects);
    try {
      for (let i = 0; i < orderedProjects.length; i++) {
        const item = orderedProjects[i];
        if (item.order !== i + 1) {
          await updateDoc(doc(db, 'projects', item.id), {
            order: i + 1,
            updatedAt: new Date().toISOString(),
          });
        }
      }
    } catch (err) {
      console.warn('Reorder batch sync warning:', err);
    }
  };

  // Articles CRUD
  const createArticle = async (article: Omit<ArticleItem, 'id'>): Promise<string> => {
    const payload = {
      ...article,
      publishedAt: article.publishedAt || new Date().toISOString().split('T')[0],
      updatedAt: new Date().toISOString(),
    };
    try {
      const docRef = await addDoc(collection(db, 'articles'), payload);
      setArticles((prev) => [...prev, { id: docRef.id, ...payload }]);
      return docRef.id;
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'articles');
    }
  };

  const updateArticle = async (id: string, updates: Partial<ArticleItem>) => {
    const payload = { ...updates, updatedAt: new Date().toISOString() };
    setArticles((prev) =>
      prev.map((a) => (a.id === id ? { ...a, ...payload } : a))
    );
    try {
      await updateDoc(doc(db, 'articles', id), payload);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `articles/${id}`);
    }
  };

  const deleteArticle = async (id: string) => {
    setArticles((prev) => prev.filter((a) => a.id !== id));
    try {
      await deleteDoc(doc(db, 'articles', id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `articles/${id}`);
    }
  };

  // Messages
  const sendMessage = async (msg: { name: string; email: string; message: string }) => {
    const payload = {
      name: msg.name.trim(),
      email: msg.email.trim(),
      message: msg.message.trim(),
      isRead: false,
      createdAt: new Date().toISOString(),
    };
    try {
      await addDoc(collection(db, 'messages'), payload);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'messages');
    }
  };

  const markMessageRead = async (id: string, isRead: boolean) => {
    setMessages((prev) =>
      prev.map((m) => (m.id === id ? { ...m, isRead } : m))
    );
    try {
      await updateDoc(doc(db, 'messages', id), { isRead });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `messages/${id}`);
    }
  };

  const deleteMessage = async (id: string) => {
    setMessages((prev) => prev.filter((m) => m.id !== id));
    try {
      await deleteDoc(doc(db, 'messages', id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `messages/${id}`);
    }
  };

  return (
    <ContentContext.Provider
      value={{
        settings,
        about,
        technologies,
        education,
        certificates,
        projects,
        articles,
        messages,
        loading,
        saveSettings,
        saveAbout,
        createTechnology,
        updateTechnology,
        deleteTechnology,
        createEducation,
        updateEducation,
        deleteEducation,
        createCertificate,
        updateCertificate,
        deleteCertificate,
        createProject,
        updateProject,
        deleteProject,
        reorderProjects,
        createArticle,
        updateArticle,
        deleteArticle,
        sendMessage,
        markMessageRead,
        deleteMessage,
      }}
    >
      {children}
    </ContentContext.Provider>
  );
}

export function useContent(): ContentContextType {
  const ctx = useContext(ContentContext);
  if (!ctx) {
    throw new Error('useContent must be used within ContentProvider');
  }
  return ctx;
}
