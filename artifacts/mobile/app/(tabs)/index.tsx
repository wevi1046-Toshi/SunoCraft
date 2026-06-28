import * as Haptics from "expo-haptics";
import { Ionicons } from "@expo/vector-icons";
import React, { useState } from "react";
import {
  Alert,
  Modal,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  ScrollView,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { BulkActionBar } from "@/components/BulkActionBar";
import { FilterBar } from "@/components/FilterBar";
import { PhotoGrid } from "@/components/PhotoGrid";
import { useLibrary } from "@/contexts/LibraryContext";
import { useProjects } from "@/contexts/ProjectContext";
import { useColors } from "@/hooks/useColors";

export default function LibraryScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const {
    allTags,
    permissionStatus,
    loading,
    selectedIds,
    filterTag,
    filterFavorites,
    searchQuery,
    requestPermission,
    toggleSelect,
    clearSelection,
    selectAll,
    setFilterTag,
    setFilterFavorites,
    setSearchQuery,
    toggleFavorite,
    addTag,
    deleteAssets,
    getFilteredAssets,
    detectDuplicates,
    duplicateGroups,
    assets,
  } = useLibrary();
  const { projects, addImageToProject } = useProjects();

  const selectionMode = selectedIds.size > 0;
  const filteredAssets = getFilteredAssets();

  const [tagModalVisible, setTagModalVisible] = useState(false);
  const [projectModalVisible, setProjectModalVisible] = useState(false);
  const [newTagInput, setNewTagInput] = useState("");

  const handleEnterSelection = (id: string) => {
    toggleSelect(id);
  };

  const handleDelete = () => {
    if (Platform.OS === "web") return;
    Alert.alert(
      "削除の確認",
      `${selectedIds.size}件の画像を削除しますか？`,
      [
        { text: "キャンセル", style: "cancel" },
        {
          text: "削除",
          style: "destructive",
          onPress: async () => {
            await deleteAssets(Array.from(selectedIds));
            clearSelection();
          },
        },
      ]
    );
  };

  const handleFavoriteSelected = () => {
    selectedIds.forEach((id) => toggleFavorite(id));
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    clearSelection();
  };

  const handleAddTag = (tag: string) => {
    selectedIds.forEach((id) => addTag(id, tag));
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setTagModalVisible(false);
    clearSelection();
  };

  const handleAddToProject = (projectId: string) => {
    selectedIds.forEach((id) => addImageToProject(projectId, id));
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setProjectModalVisible(false);
    clearSelection();
  };

  if (permissionStatus !== "granted") {
    return (
      <View
        style={[
          styles.permissionContainer,
          {
            backgroundColor: colors.background,
            paddingTop: insets.top + 20,
          },
        ]}
      >
        <Ionicons name="images-outline" size={64} color={colors.primary} />
        <Text style={[styles.permTitle, { color: colors.foreground }]}>
          フォトライブラリ
        </Text>
        <Text style={[styles.permDesc, { color: colors.mutedForeground }]}>
          {permissionStatus === "denied"
            ? Platform.OS === "web"
              ? "Webブラウザでは画像ライブラリにアクセスできません。\nスマートフォンでご利用ください。"
              : "アクセスが拒否されました。設定アプリから許可してください。"
            : "スマートフォン内の画像を管理するために\nフォトライブラリへのアクセスが必要です。"}
        </Text>
        {permissionStatus !== "denied" && Platform.OS !== "web" && (
          <TouchableOpacity
            onPress={requestPermission}
            style={[styles.permBtn, { backgroundColor: colors.primary }]}
          >
            <Text style={styles.permBtnText}>アクセスを許可</Text>
          </TouchableOpacity>
        )}
      </View>
    );
  }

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
        <Text style={[styles.headerTitle, { color: colors.foreground }]}>
          ライブラリ
        </Text>
        <View style={styles.headerRight}>
          {duplicateGroups.length > 0 && (
            <View style={[styles.dupBadge, { backgroundColor: colors.warning }]}>
              <Text style={styles.dupBadgeText}>{duplicateGroups.length}組</Text>
            </View>
          )}
          <TouchableOpacity
            onPress={detectDuplicates}
            style={styles.headerBtn}
          >
            <Ionicons
              name="copy-outline"
              size={22}
              color={colors.mutedForeground}
            />
          </TouchableOpacity>
          <Text style={[styles.count, { color: colors.mutedForeground }]}>
            {filteredAssets.length}枚
          </Text>
        </View>
      </View>

      <FilterBar
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        tags={allTags}
        activeTag={filterTag}
        onTagPress={setFilterTag}
        favoritesActive={filterFavorites}
        onFavoritesPress={() => setFilterFavorites(!filterFavorites)}
      />

      {duplicateGroups.length > 0 && (
        <View
          style={[
            styles.dupBanner,
            {
              backgroundColor: colors.warning + "22",
              borderColor: colors.warning,
            },
          ]}
        >
          <Ionicons name="warning-outline" size={14} color={colors.warning} />
          <Text style={[styles.dupBannerText, { color: colors.warning }]}>
            {duplicateGroups.length}組の重複候補が見つかりました
          </Text>
        </View>
      )}

      <PhotoGrid
        assets={filteredAssets}
        selectedIds={selectedIds}
        selectionMode={selectionMode}
        onToggleSelect={toggleSelect}
        onEnterSelection={handleEnterSelection}
        loading={loading}
        emptyText={
          searchQuery || filterTag || filterFavorites
            ? "条件に一致する画像がありません"
            : "画像がありません"
        }
      />

      {selectionMode && (
        <BulkActionBar
          selectedCount={selectedIds.size}
          onClear={clearSelection}
          onSelectAll={selectAll}
          onAddTag={() => setTagModalVisible(true)}
          onAddToProject={() => setProjectModalVisible(true)}
          onDelete={handleDelete}
          onFavorite={handleFavoriteSelected}
        />
      )}

      <Modal
        visible={tagModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setTagModalVisible(false)}
      >
        <TouchableOpacity
          style={styles.modalBackdrop}
          activeOpacity={1}
          onPress={() => setTagModalVisible(false)}
        />
        <View
          style={[
            styles.modalSheet,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}
        >
          <Text style={[styles.modalTitle, { color: colors.foreground }]}>
            タグを追加
          </Text>
          <View style={styles.tagInputRow}>
            <TextInput
              value={newTagInput}
              onChangeText={setNewTagInput}
              placeholder="新しいタグ名"
              placeholderTextColor={colors.mutedForeground}
              style={[
                styles.tagInput,
                {
                  color: colors.foreground,
                  backgroundColor: colors.secondary,
                  borderColor: colors.border,
                },
              ]}
            />
            <TouchableOpacity
              onPress={() => {
                if (newTagInput.trim()) {
                  handleAddTag(newTagInput.trim());
                  setNewTagInput("");
                }
              }}
              style={[styles.tagInputBtn, { backgroundColor: colors.primary }]}
            >
              <Ionicons name="add" size={20} color="#fff" />
            </TouchableOpacity>
          </View>
          <ScrollView style={styles.tagList}>
            {allTags.map((tag) => (
              <TouchableOpacity
                key={tag}
                onPress={() => handleAddTag(tag)}
                style={[styles.tagItem, { borderBottomColor: colors.border }]}
              >
                <Ionicons name="pricetag" size={14} color={colors.accent} />
                <Text
                  style={[styles.tagItemText, { color: colors.foreground }]}
                >
                  {tag}
                </Text>
                <Ionicons
                  name="chevron-forward"
                  size={14}
                  color={colors.mutedForeground}
                />
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      </Modal>

      <Modal
        visible={projectModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setProjectModalVisible(false)}
      >
        <TouchableOpacity
          style={styles.modalBackdrop}
          activeOpacity={1}
          onPress={() => setProjectModalVisible(false)}
        />
        <View
          style={[
            styles.modalSheet,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}
        >
          <Text style={[styles.modalTitle, { color: colors.foreground }]}>
            プロジェクトに追加
          </Text>
          {projects.length === 0 ? (
            <View style={styles.noProjectsContainer}>
              <Ionicons
                name="folder-open-outline"
                size={40}
                color={colors.mutedForeground}
              />
              <Text
                style={[
                  styles.noProjectsText,
                  { color: colors.mutedForeground },
                ]}
              >
                プロジェクトがありません
              </Text>
            </View>
          ) : (
            <ScrollView style={styles.tagList}>
              {projects.map((project) => (
                <TouchableOpacity
                  key={project.id}
                  onPress={() => handleAddToProject(project.id)}
                  style={[styles.tagItem, { borderBottomColor: colors.border }]}
                >
                  <Ionicons name="folder" size={14} color={colors.primary} />
                  <Text
                    style={[styles.tagItemText, { color: colors.foreground }]}
                  >
                    {project.name}
                  </Text>
                  <Text
                    style={[
                      styles.tagItemSub,
                      { color: colors.mutedForeground },
                    ]}
                  >
                    {project.imageIds.length}枚
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          )}
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  headerTitle: {
    fontSize: 24,
    fontFamily: "Inter_700Bold",
    flex: 1,
  },
  headerRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  headerBtn: {
    padding: 4,
  },
  count: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
  },
  dupBadge: {
    borderRadius: 10,
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  dupBadgeText: {
    fontSize: 10,
    fontFamily: "Inter_600SemiBold",
    color: "#fff",
  },
  dupBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginHorizontal: 12,
    marginBottom: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
  },
  dupBannerText: {
    fontSize: 12,
    fontFamily: "Inter_500Medium",
    flex: 1,
  },
  permissionContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 32,
    gap: 16,
  },
  permTitle: {
    fontSize: 22,
    fontFamily: "Inter_700Bold",
    textAlign: "center",
  },
  permDesc: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
    lineHeight: 22,
  },
  permBtn: {
    paddingHorizontal: 32,
    paddingVertical: 14,
    borderRadius: 12,
    marginTop: 8,
  },
  permBtnText: {
    color: "#fff",
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.6)",
  },
  modalSheet: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    borderTopWidth: 1,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    paddingTop: 16,
    maxHeight: "60%",
  },
  modalTitle: {
    fontSize: 16,
    fontFamily: "Inter_600SemiBold",
    textAlign: "center",
    marginBottom: 16,
    paddingHorizontal: 16,
  },
  tagInputRow: {
    flexDirection: "row",
    paddingHorizontal: 16,
    gap: 8,
    marginBottom: 12,
  },
  tagInput: {
    flex: 1,
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    fontFamily: "Inter_400Regular",
  },
  tagInputBtn: {
    borderRadius: 10,
    paddingHorizontal: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  tagList: {
    maxHeight: 300,
  },
  tagItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  tagItemText: {
    flex: 1,
    fontSize: 14,
    fontFamily: "Inter_400Regular",
  },
  tagItemSub: {
    fontSize: 12,
  },
  noProjectsContainer: {
    alignItems: "center",
    justifyContent: "center",
    padding: 32,
    gap: 12,
  },
  noProjectsText: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
  },
});
