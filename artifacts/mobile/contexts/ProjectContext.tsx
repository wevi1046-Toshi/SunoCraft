import AsyncStorage from "@react-native-async-storage/async-storage";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";

export type ProjectStatus = "drafting" | "published" | "completed";

export interface StatRecord {
  date: number;
  plays: number;
  likes: number;
  comments: number;
}

export interface Project {
  id: string;
  name: string;
  description: string;
  imageIds: string[];
  coverImageId?: string;
  tags: string[];
  createdAt: number;
  updatedAt: number;
  sunoUrl?: string;
  sunoSongTitle?: string;
  status: ProjectStatus;
  lyrics: string;
  hookVideoUri?: string;
  finishedSongUri?: string;
  productionDate?: number;
  publishDate?: number;
  stats: StatRecord[];
}

export interface XTemplate {
  id: string;
  name: string;
  content: string;
  createdAt: number;
}

interface ProjectState {
  projects: Project[];
  templates: XTemplate[];
}

interface ProjectActions {
  createProject: (name: string, description?: string) => Project;
  updateProject: (id: string, update: Partial<Project>) => void;
  deleteProject: (id: string) => void;
  addImageToProject: (projectId: string, imageId: string) => void;
  removeImageFromProject: (projectId: string, imageId: string) => void;
  getProjectById: (id: string) => Project | undefined;
  addStatRecord: (
    projectId: string,
    record: Omit<StatRecord, "date">
  ) => void;
  createTemplate: (name: string, content: string) => XTemplate;
  updateTemplate: (id: string, update: Partial<XTemplate>) => void;
  deleteTemplate: (id: string) => void;
}

type ProjectContextType = ProjectState & ProjectActions;

const ProjectContext = createContext<ProjectContextType | null>(null);

const PROJECTS_KEY = "projects_v2";
const TEMPLATES_KEY = "x_templates_v1";

const DEFAULT_TEMPLATES: XTemplate[] = [
  {
    id: "tpl1",
    name: "新曲リリース",
    content:
      "🎵 新曲公開しました！\n\n{{タイトル}}\n\n#Suno #AIMusic #音楽生成",
    createdAt: Date.now(),
  },
  {
    id: "tpl2",
    name: "制作過程シェア",
    content:
      "制作中の楽曲のジャケット画像です✨\n\n{{説明}}\n\n#Suno #AIArt #音楽制作",
    createdAt: Date.now(),
  },
  {
    id: "tpl3",
    name: "完成報告",
    content:
      "完成しました！\n\n曲名: {{タイトル}}\nジャンル: {{ジャンル}}\n\n#Suno #AI楽曲 #音楽",
    createdAt: Date.now(),
  },
];

function genId() {
  return Date.now().toString() + Math.random().toString(36).substr(2, 9);
}

function migrateProject(raw: Record<string, unknown>): Project {
  return {
    id: (raw.id as string) ?? genId(),
    name: (raw.name as string) ?? "",
    description: (raw.description as string) ?? "",
    imageIds: (raw.imageIds as string[]) ?? [],
    coverImageId: raw.coverImageId as string | undefined,
    tags: (raw.tags as string[]) ?? [],
    createdAt: (raw.createdAt as number) ?? Date.now(),
    updatedAt: (raw.updatedAt as number) ?? Date.now(),
    sunoUrl: raw.sunoUrl as string | undefined,
    sunoSongTitle: raw.sunoSongTitle as string | undefined,
    status: (raw.status as ProjectStatus) ?? "drafting",
    lyrics: (raw.lyrics as string) ?? "",
    hookVideoUri: raw.hookVideoUri as string | undefined,
    finishedSongUri: raw.finishedSongUri as string | undefined,
    productionDate: raw.productionDate as number | undefined,
    publishDate: raw.publishDate as number | undefined,
    stats: (raw.stats as StatRecord[]) ?? [],
  };
}

export function ProjectProvider({ children }: { children: React.ReactNode }) {
  const [projects, setProjects] = useState<Project[]>([]);
  const [templates, setTemplates] = useState<XTemplate[]>(DEFAULT_TEMPLATES);

  useEffect(() => {
    load();
  }, []);

  const load = async () => {
    try {
      const pRaw = await AsyncStorage.getItem(PROJECTS_KEY);
      if (pRaw) {
        const parsed = JSON.parse(pRaw) as Record<string, unknown>[];
        setProjects(parsed.map(migrateProject));
      } else {
        const legacyRaw = await AsyncStorage.getItem("projects_v1");
        if (legacyRaw) {
          const parsed = JSON.parse(legacyRaw) as Record<string, unknown>[];
          setProjects(parsed.map(migrateProject));
        }
      }
      const tRaw = await AsyncStorage.getItem(TEMPLATES_KEY);
      if (tRaw) setTemplates(JSON.parse(tRaw));
    } catch {}
  };

  const saveProjects = async (list: Project[]) => {
    await AsyncStorage.setItem(PROJECTS_KEY, JSON.stringify(list));
  };

  const saveTemplates = async (list: XTemplate[]) => {
    await AsyncStorage.setItem(TEMPLATES_KEY, JSON.stringify(list));
  };

  const createProject = (name: string, description = ""): Project => {
    const project: Project = {
      id: genId(),
      name,
      description,
      imageIds: [],
      tags: [],
      createdAt: Date.now(),
      updatedAt: Date.now(),
      status: "drafting",
      lyrics: "",
      stats: [],
    };
    setProjects((prev) => {
      const next = [project, ...prev];
      saveProjects(next);
      return next;
    });
    return project;
  };

  const updateProject = (id: string, update: Partial<Project>) => {
    setProjects((prev) => {
      const next = prev.map((p) =>
        p.id === id ? { ...p, ...update, updatedAt: Date.now() } : p
      );
      saveProjects(next);
      return next;
    });
  };

  const deleteProject = (id: string) => {
    setProjects((prev) => {
      const next = prev.filter((p) => p.id !== id);
      saveProjects(next);
      return next;
    });
  };

  const addImageToProject = (projectId: string, imageId: string) => {
    setProjects((prev) => {
      const next = prev.map((p) => {
        if (p.id !== projectId) return p;
        if (p.imageIds.includes(imageId)) return p;
        return {
          ...p,
          imageIds: [...p.imageIds, imageId],
          coverImageId: p.coverImageId ?? imageId,
          updatedAt: Date.now(),
        };
      });
      saveProjects(next);
      return next;
    });
  };

  const removeImageFromProject = (projectId: string, imageId: string) => {
    setProjects((prev) => {
      const next = prev.map((p) => {
        if (p.id !== projectId) return p;
        const newIds = p.imageIds.filter((id) => id !== imageId);
        const newCover =
          p.coverImageId === imageId ? newIds[0] : p.coverImageId;
        return {
          ...p,
          imageIds: newIds,
          coverImageId: newCover,
          updatedAt: Date.now(),
        };
      });
      saveProjects(next);
      return next;
    });
  };

  const addStatRecord = (
    projectId: string,
    record: Omit<StatRecord, "date">
  ) => {
    setProjects((prev) => {
      const next = prev.map((p) => {
        if (p.id !== projectId) return p;
        const newStat: StatRecord = { ...record, date: Date.now() };
        return {
          ...p,
          stats: [...p.stats, newStat],
          updatedAt: Date.now(),
        };
      });
      saveProjects(next);
      return next;
    });
  };

  const getProjectById = useCallback(
    (id: string) => projects.find((p) => p.id === id),
    [projects]
  );

  const createTemplate = (name: string, content: string): XTemplate => {
    const tpl: XTemplate = {
      id: genId(),
      name,
      content,
      createdAt: Date.now(),
    };
    setTemplates((prev) => {
      const next = [tpl, ...prev];
      saveTemplates(next);
      return next;
    });
    return tpl;
  };

  const updateTemplate = (id: string, update: Partial<XTemplate>) => {
    setTemplates((prev) => {
      const next = prev.map((t) => (t.id === id ? { ...t, ...update } : t));
      saveTemplates(next);
      return next;
    });
  };

  const deleteTemplate = (id: string) => {
    setTemplates((prev) => {
      const next = prev.filter((t) => t.id !== id);
      saveTemplates(next);
      return next;
    });
  };

  const value: ProjectContextType = {
    projects,
    templates,
    createProject,
    updateProject,
    deleteProject,
    addImageToProject,
    removeImageFromProject,
    getProjectById,
    addStatRecord,
    createTemplate,
    updateTemplate,
    deleteTemplate,
  };

  return (
    <ProjectContext.Provider value={value}>{children}</ProjectContext.Provider>
  );
}

export function useProjects() {
  const ctx = useContext(ProjectContext);
  if (!ctx) throw new Error("useProjects must be used within ProjectProvider");
  return ctx;
}
