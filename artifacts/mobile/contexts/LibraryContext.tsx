import AsyncStorage from "@react-native-async-storage/async-storage";
import * as MediaLibrary from "expo-media-library";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { Platform } from "react-native";

export interface AssetMeta {
  id: string;
  uri: string;
  filename: string;
  creationTime: number;
  modificationTime: number;
  width: number;
  height: number;
  albumId?: string;
  albumName?: string;
  tags: string[];
  isFavorite: boolean;
  projectIds: string[];
  fileSize?: number;
}

export interface AlbumInfo {
  id: string;
  title: string;
  count: number;
}

interface LibraryState {
  assets: AssetMeta[];
  albums: AlbumInfo[];
  allTags: string[];
  permissionStatus: "undetermined" | "granted" | "denied";
  loading: boolean;
  selectedIds: Set<string>;
  filterTag: string | null;
  filterAlbum: string | null;
  filterFavorites: boolean;
  searchQuery: string;
  duplicateGroups: AssetMeta[][];
}

interface LibraryActions {
  requestPermission: () => Promise<void>;
  reload: () => Promise<void>;
  toggleSelect: (id: string) => void;
  clearSelection: () => void;
  selectAll: () => void;
  setFilterTag: (tag: string | null) => void;
  setFilterAlbum: (album: string | null) => void;
  setFilterFavorites: (v: boolean) => void;
  setSearchQuery: (q: string) => void;
  toggleFavorite: (id: string) => void;
  addTag: (id: string, tag: string) => void;
  removeTag: (id: string, tag: string) => void;
  addGlobalTag: (tag: string) => void;
  removeGlobalTag: (tag: string) => void;
  assignProject: (assetId: string, projectId: string) => void;
  removeProject: (assetId: string, projectId: string) => void;
  detectDuplicates: () => void;
  getFilteredAssets: () => AssetMeta[];
  getAssetById: (id: string) => AssetMeta | undefined;
  deleteAssets: (ids: string[]) => Promise<void>;
}

const STORAGE_KEY = "library_meta_v1";
const TAGS_KEY = "library_tags_v1";

type LibraryContextType = LibraryState & LibraryActions;

const LibraryContext = createContext<LibraryContextType | null>(null);

export function LibraryProvider({ children }: { children: React.ReactNode }) {
  const [assets, setAssets] = useState<AssetMeta[]>([]);
  const [albums, setAlbums] = useState<AlbumInfo[]>([]);
  const [allTags, setAllTags] = useState<string[]>([
    "Sunoジャケット",
    "お気に入り素材",
    "投稿用",
    "背景",
    "ロゴ",
  ]);
  const [permissionStatus, setPermissionStatus] = useState<
    "undetermined" | "granted" | "denied"
  >("undetermined");
  const [loading, setLoading] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [filterTag, setFilterTag] = useState<string | null>(null);
  const [filterAlbum, setFilterAlbum] = useState<string | null>(null);
  const [filterFavorites, setFilterFavorites] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [metaMap, setMetaMap] = useState<
    Record<string, { tags: string[]; isFavorite: boolean; projectIds: string[] }>
  >({});
  const [duplicateGroups, setDuplicateGroups] = useState<AssetMeta[][]>([]);

  useEffect(() => {
    loadMeta();
    loadTags();
    checkPermission();
  }, []);

  const checkPermission = async () => {
    if (Platform.OS === "web") {
      setPermissionStatus("denied");
      return;
    }
    const { status } = await MediaLibrary.getPermissionsAsync();
    if (status === "granted") {
      setPermissionStatus("granted");
      loadAssets();
    } else {
      setPermissionStatus("undetermined");
    }
  };

  const loadMeta = async () => {
    try {
      const raw = await AsyncStorage.getItem(STORAGE_KEY);
      if (raw) setMetaMap(JSON.parse(raw));
    } catch {}
  };

  const loadTags = async () => {
    try {
      const raw = await AsyncStorage.getItem(TAGS_KEY);
      if (raw) setAllTags(JSON.parse(raw));
    } catch {}
  };

  const saveMeta = async (
    map: Record<
      string,
      { tags: string[]; isFavorite: boolean; projectIds: string[] }
    >
  ) => {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(map));
  };

  const saveTags = async (tags: string[]) => {
    await AsyncStorage.setItem(TAGS_KEY, JSON.stringify(tags));
  };

  const requestPermission = async () => {
    if (Platform.OS === "web") return;
    const { status } = await MediaLibrary.requestPermissionsAsync();
    setPermissionStatus(status === "granted" ? "granted" : "denied");
    if (status === "granted") {
      await loadAssets();
    }
  };

  const loadAssets = useCallback(async () => {
    if (Platform.OS === "web") return;
    setLoading(true);
    try {
      const albumsResult = await MediaLibrary.getAlbumsAsync();
      const albumInfos: AlbumInfo[] = albumsResult.map((a) => ({
        id: a.id,
        title: a.title,
        count: a.assetCount ?? 0,
      }));
      setAlbums(albumInfos);

      let allAssets: MediaLibrary.Asset[] = [];
      let hasMore = true;
      let after: string | undefined = undefined;
      while (hasMore) {
        const page = await MediaLibrary.getAssetsAsync({
          mediaType: "photo",
          first: 200,
          after,
          sortBy: [MediaLibrary.SortBy.creationTime],
        });
        allAssets = [...allAssets, ...page.assets];
        hasMore = page.hasNextPage;
        after = page.endCursor;
        if (allAssets.length >= 2000) break;
      }

      const latestMeta = await AsyncStorage.getItem(STORAGE_KEY);
      const meta = latestMeta ? JSON.parse(latestMeta) : {};

      const assetMetas: AssetMeta[] = allAssets.map((a) => {
        const m = meta[a.id] ?? {
          tags: [],
          isFavorite: false,
          projectIds: [],
        };
        return {
          id: a.id,
          uri: a.uri,
          filename: a.filename,
          creationTime: a.creationTime,
          modificationTime: a.modificationTime,
          width: a.width,
          height: a.height,
          tags: m.tags,
          isFavorite: m.isFavorite,
          projectIds: m.projectIds,
        };
      });
      setAssets(assetMetas);
    } finally {
      setLoading(false);
    }
  }, []);

  const reload = useCallback(async () => {
    await loadAssets();
  }, [loadAssets]);

  const updateMeta = async (id: string, update: Partial<{ tags: string[]; isFavorite: boolean; projectIds: string[] }>) => {
    setMetaMap((prev) => {
      const existing = prev[id] ?? { tags: [], isFavorite: false, projectIds: [] };
      const next = { ...prev, [id]: { ...existing, ...update } };
      saveMeta(next);
      setAssets((assets) =>
        assets.map((a) =>
          a.id === id ? { ...a, ...update } : a
        )
      );
      return next;
    });
  };

  const toggleFavorite = (id: string) => {
    const current = metaMap[id]?.isFavorite ?? false;
    updateMeta(id, { isFavorite: !current });
  };

  const addTag = (id: string, tag: string) => {
    const current = metaMap[id]?.tags ?? [];
    if (!current.includes(tag)) {
      updateMeta(id, { tags: [...current, tag] });
    }
  };

  const removeTag = (id: string, tag: string) => {
    const current = metaMap[id]?.tags ?? [];
    updateMeta(id, { tags: current.filter((t) => t !== tag) });
  };

  const addGlobalTag = (tag: string) => {
    setAllTags((prev) => {
      if (prev.includes(tag)) return prev;
      const next = [...prev, tag];
      saveTags(next);
      return next;
    });
  };

  const removeGlobalTag = (tag: string) => {
    setAllTags((prev) => {
      const next = prev.filter((t) => t !== tag);
      saveTags(next);
      return next;
    });
  };

  const assignProject = (assetId: string, projectId: string) => {
    const current = metaMap[assetId]?.projectIds ?? [];
    if (!current.includes(projectId)) {
      updateMeta(assetId, { projectIds: [...current, projectId] });
    }
  };

  const removeProject = (assetId: string, projectId: string) => {
    const current = metaMap[assetId]?.projectIds ?? [];
    updateMeta(assetId, { projectIds: current.filter((p) => p !== projectId) });
  };

  const detectDuplicates = () => {
    const groups: Map<string, AssetMeta[]> = new Map();
    for (const asset of assets) {
      const key = `${asset.filename}_${asset.width}x${asset.height}`;
      const existing = groups.get(key) ?? [];
      groups.set(key, [...existing, asset]);
    }
    const dupes = Array.from(groups.values()).filter((g) => g.length > 1);
    setDuplicateGroups(dupes);
  };

  const getFilteredAssets = useCallback((): AssetMeta[] => {
    let filtered = assets;
    if (filterFavorites) filtered = filtered.filter((a) => a.isFavorite);
    if (filterTag) filtered = filtered.filter((a) => a.tags.includes(filterTag));
    if (filterAlbum) filtered = filtered.filter((a) => a.albumId === filterAlbum);
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (a) =>
          a.filename.toLowerCase().includes(q) ||
          a.tags.some((t) => t.toLowerCase().includes(q))
      );
    }
    return filtered;
  }, [assets, filterFavorites, filterTag, filterAlbum, searchQuery]);

  const getAssetById = (id: string) => assets.find((a) => a.id === id);

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const clearSelection = () => setSelectedIds(new Set());

  const selectAll = () => {
    const filtered = getFilteredAssets();
    setSelectedIds(new Set(filtered.map((a) => a.id)));
  };

  const deleteAssets = async (ids: string[]) => {
    if (Platform.OS === "web") return;
    await MediaLibrary.deleteAssetsAsync(ids);
    setAssets((prev) => prev.filter((a) => !ids.includes(a.id)));
    setSelectedIds((prev) => {
      const next = new Set(prev);
      ids.forEach((id) => next.delete(id));
      return next;
    });
  };

  const value: LibraryContextType = {
    assets,
    albums,
    allTags,
    permissionStatus,
    loading,
    selectedIds,
    filterTag,
    filterAlbum,
    filterFavorites,
    searchQuery,
    duplicateGroups,
    requestPermission,
    reload,
    toggleSelect,
    clearSelection,
    selectAll,
    setFilterTag,
    setFilterAlbum,
    setFilterFavorites,
    setSearchQuery,
    toggleFavorite,
    addTag,
    removeTag,
    addGlobalTag,
    removeGlobalTag,
    assignProject,
    removeProject,
    detectDuplicates,
    getFilteredAssets,
    getAssetById,
    deleteAssets,
  };

  return (
    <LibraryContext.Provider value={value}>{children}</LibraryContext.Provider>
  );
}

export function useLibrary() {
  const ctx = useContext(LibraryContext);
  if (!ctx) throw new Error("useLibrary must be used within LibraryProvider");
  return ctx;
}
