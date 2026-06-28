import * as Haptics from "expo-haptics";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import React, { useState, useMemo } from "react";
import {
  Alert,
  FlatList,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ProjectCard } from "@/components/ProjectCard";
import { useProjects, ProjectStatus } from "@/contexts/ProjectContext";
import { useColors } from "@/hooks/useColors";

const STATUS_FILTERS: { key: ProjectStatus | "all"; label: string }[] = [
  { key: "all", label: "すべて" },
  { key: "drafting", label: "制作中" },
  { key: "published", label: "公開済" },
  { key: "completed", label: "完了" },
];

const STATUS_COLORS: Record<ProjectStatus, string> = {
  drafting: "#f59e0b",
  published: "#22c55e",
  completed: "#6b7280",
};

export default function ProjectsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { projects, createProject, deleteProject } = useProjects();
  const [createModalVisible, setCreateModalVisible] = useState(false);
  const [newName, setNewName] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const [statusFilter, setStatusFilter] = useState<ProjectStatus | "all">("all");

  const filteredProjects = useMemo(() => {
    if (statusFilter === "all") return projects;
    return projects.filter((p) => (p.status ?? "drafting") === statusFilter);
  }, [projects, statusFilter]);

  const handleCreate = () => {
    if (!newName.trim()) return;
    createProject(newName.trim(), newDesc.trim());
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setNewName("");
    setNewDesc("");
    setCreateModalVisible(false);
  };

  const handleLongPress = (id: string, name: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    Alert.alert(name, "このプロジェクトを削除しますか？", [
      { text: "キャンセル", style: "cancel" },
      {
        text: "削除",
        style: "destructive",
        onPress: () => deleteProject(id),
      },
    ]);
  };

  const counts: Record<ProjectStatus | "all", number> = {
    all: projects.length,
    drafting: projects.filter((p) => (p.status ?? "drafting") === "drafting").length,
    published: projects.filter((p) => p.status === "published").length,
    completed: projects.filter((p) => p.status === "completed").length,
  };

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: colors.background,
          paddingTop: Platform.OS === "web" ? 67 : insets.top,
        },
      ]}
    >
      <View style={styles.header}>
        <View>
          <Text style={[styles.headerTitle, { color: colors.foreground }]}>
            プロジェクト
          </Text>
          <Text style={[styles.headerSub, { color: colors.mutedForeground }]}>
            Suno制作管理
          </Text>
        </View>
        <TouchableOpacity
          onPress={() => setCreateModalVisible(true)}
          style={[styles.addBtn, { backgroundColor: colors.primary }]}
        >
          <Ionicons name="add" size={20} color="#fff" />
        </TouchableOpacity>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filterRow}
      >
        {STATUS_FILTERS.map((f) => {
          const isActive = statusFilter === f.key;
          const dotColor = f.key !== "all" ? STATUS_COLORS[f.key as ProjectStatus] : colors.primary;
          return (
            <TouchableOpacity
              key={f.key}
              onPress={() => setStatusFilter(f.key)}
              style={[
                styles.filterChip,
                {
                  backgroundColor: isActive ? colors.primary + "22" : colors.secondary,
                  borderColor: isActive ? colors.primary : colors.border,
                },
              ]}
            >
              {f.key !== "all" && (
                <View style={[styles.filterDot, { backgroundColor: dotColor }]} />
              )}
              <Text
                style={[
                  styles.filterChipText,
                  { color: isActive ? colors.primary : colors.mutedForeground },
                ]}
              >
                {f.label}
              </Text>
              <View
                style={[
                  styles.filterCount,
                  { backgroundColor: isActive ? colors.primary : colors.muted },
                ]}
              >
                <Text style={styles.filterCountText}>{counts[f.key]}</Text>
              </View>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {filteredProjects.length === 0 ? (
        <View style={styles.emptyContainer}>
          <MaterialCommunityIcons
            name="music-circle-outline"
            size={72}
            color={colors.mutedForeground}
          />
          <Text style={[styles.emptyTitle, { color: colors.foreground }]}>
            {statusFilter === "all" ? "プロジェクトなし" : "該当なし"}
          </Text>
          <Text style={[styles.emptyDesc, { color: colors.mutedForeground }]}>
            {statusFilter === "all"
              ? "Sunoの楽曲ごとにプロジェクトを作成し、\nジャケット画像や素材を整理できます"
              : `「${STATUS_FILTERS.find((f) => f.key === statusFilter)?.label}」のプロジェクトがありません`}
          </Text>
          {statusFilter === "all" && (
            <TouchableOpacity
              onPress={() => setCreateModalVisible(true)}
              style={[styles.emptyBtn, { backgroundColor: colors.primary }]}
            >
              <Ionicons name="add" size={16} color="#fff" />
              <Text style={styles.emptyBtnText}>プロジェクトを作成</Text>
            </TouchableOpacity>
          )}
        </View>
      ) : (
        <FlatList
          data={filteredProjects}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <ProjectCard
              project={item}
              onLongPress={() => handleLongPress(item.id, item.name)}
            />
          )}
          numColumns={2}
          columnWrapperStyle={styles.row}
          contentContainerStyle={[
            styles.grid,
            Platform.OS === "web" && { paddingBottom: 34 },
          ]}
          scrollEnabled={filteredProjects.length > 0}
          showsVerticalScrollIndicator={false}
          ListHeaderComponent={
            <View style={styles.listHeader}>
              <Text
                style={[styles.projectCount, { color: colors.mutedForeground }]}
              >
                {filteredProjects.length}件
              </Text>
            </View>
          }
        />
      )}

      <Modal
        visible={createModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setCreateModalVisible(false)}
      >
        <TouchableOpacity
          style={styles.backdrop}
          activeOpacity={1}
          onPress={() => setCreateModalVisible(false)}
        />
        <View
          style={[
            styles.sheet,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}
        >
          <View style={styles.sheetHandle} />
          <Text style={[styles.sheetTitle, { color: colors.foreground }]}>
            新しいプロジェクト
          </Text>
          <View style={styles.form}>
            <Text style={[styles.label, { color: colors.mutedForeground }]}>
              プロジェクト名
            </Text>
            <TextInput
              value={newName}
              onChangeText={setNewName}
              placeholder="例: 夏の想い出"
              placeholderTextColor={colors.mutedForeground}
              style={[
                styles.input,
                {
                  color: colors.foreground,
                  backgroundColor: colors.secondary,
                  borderColor: colors.border,
                },
              ]}
              autoFocus
            />
            <Text
              style={[
                styles.label,
                { color: colors.mutedForeground, marginTop: 12 },
              ]}
            >
              Suno曲タイトル（任意）
            </Text>
            <TextInput
              value={newDesc}
              onChangeText={setNewDesc}
              placeholder="Sunoで作った楽曲のタイトル"
              placeholderTextColor={colors.mutedForeground}
              style={[
                styles.input,
                {
                  color: colors.foreground,
                  backgroundColor: colors.secondary,
                  borderColor: colors.border,
                },
              ]}
            />
          </View>
          <View style={styles.sheetActions}>
            <TouchableOpacity
              onPress={() => setCreateModalVisible(false)}
              style={[
                styles.cancelBtn,
                { borderColor: colors.border, backgroundColor: colors.secondary },
              ]}
            >
              <Text style={[styles.cancelBtnText, { color: colors.foreground }]}>
                キャンセル
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={handleCreate}
              style={[
                styles.createBtn,
                {
                  backgroundColor: newName.trim()
                    ? colors.primary
                    : colors.muted,
                },
              ]}
              disabled={!newName.trim()}
            >
              <Text style={styles.createBtnText}>作成</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  headerTitle: {
    fontSize: 24,
    fontFamily: "Inter_700Bold",
  },
  headerSub: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
  },
  addBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  filterRow: {
    paddingHorizontal: 16,
    paddingBottom: 10,
    gap: 8,
  },
  filterChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
    borderWidth: 1,
  },
  filterDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  filterChipText: {
    fontSize: 12,
    fontFamily: "Inter_600SemiBold",
  },
  filterCount: {
    borderRadius: 8,
    paddingHorizontal: 5,
    paddingVertical: 1,
    minWidth: 18,
    alignItems: "center",
  },
  filterCountText: {
    color: "#fff",
    fontSize: 10,
    fontFamily: "Inter_700Bold",
  },
  listHeader: {
    paddingHorizontal: 4,
    paddingBottom: 8,
  },
  projectCount: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
  },
  grid: {
    paddingHorizontal: 16,
    paddingTop: 4,
  },
  row: {
    gap: 16,
    marginBottom: 16,
  },
  emptyContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 32,
    gap: 12,
  },
  emptyTitle: {
    fontSize: 20,
    fontFamily: "Inter_700Bold",
  },
  emptyDesc: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
    lineHeight: 22,
  },
  emptyBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
    marginTop: 8,
  },
  emptyBtnText: {
    color: "#fff",
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
  },
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.6)",
  },
  sheet: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    borderTopWidth: 1,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    padding: 20,
    paddingBottom: 40,
  },
  sheetHandle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: "#555",
    alignSelf: "center",
    marginBottom: 16,
  },
  sheetTitle: {
    fontSize: 18,
    fontFamily: "Inter_700Bold",
    marginBottom: 20,
    textAlign: "center",
  },
  form: { gap: 4 },
  label: {
    fontSize: 12,
    fontFamily: "Inter_500Medium",
    marginBottom: 4,
  },
  input: {
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 12,
    fontSize: 15,
    fontFamily: "Inter_400Regular",
  },
  sheetActions: {
    flexDirection: "row",
    gap: 12,
    marginTop: 24,
  },
  cancelBtn: {
    flex: 1,
    borderRadius: 12,
    borderWidth: 1,
    paddingVertical: 14,
    alignItems: "center",
  },
  cancelBtnText: {
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
  },
  createBtn: {
    flex: 1,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: "center",
  },
  createBtnText: {
    color: "#fff",
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
  },
});
