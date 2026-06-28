import * as Haptics from "expo-haptics";
import { Image } from "expo-image";
import { router, useLocalSearchParams } from "expo-router";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import React, { useState } from "react";
import {
  Alert,
  Dimensions,
  FlatList,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  Linking,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useLibrary } from "@/contexts/LibraryContext";
import { useProjects } from "@/contexts/ProjectContext";
import { useColors } from "@/hooks/useColors";

const { width: SCREEN_W } = Dimensions.get("window");
const COLS = 3;
const GAP = 2;
const CELL = (SCREEN_W - GAP * (COLS + 1)) / COLS;

export default function ProjectDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { getProjectById, updateProject, deleteProject, removeImageFromProject } =
    useProjects();
  const { getAssetById } = useLibrary();

  const project = getProjectById(id ?? "");
  const [editMode, setEditMode] = useState(false);
  const [editName, setEditName] = useState(project?.name ?? "");
  const [editDesc, setEditDesc] = useState(project?.description ?? "");
  const [editSunoTitle, setEditSunoTitle] = useState(
    project?.sunoSongTitle ?? ""
  );
  const [editSunoUrl, setEditSunoUrl] = useState(project?.sunoUrl ?? "");

  if (!project) {
    return (
      <View
        style={[styles.container, { backgroundColor: colors.background }]}
      >
        <TouchableOpacity
          onPress={() => router.back()}
          style={[styles.backBtn, { top: insets.top + 12 }]}
        >
          <Ionicons name="chevron-back" size={22} color={colors.foreground} />
        </TouchableOpacity>
        <Text
          style={[styles.notFound, { color: colors.mutedForeground }]}
        >
          プロジェクトが見つかりません
        </Text>
      </View>
    );
  }

  const projectImages = project.imageIds
    .map((imgId) => getAssetById(imgId))
    .filter(Boolean) as NonNullable<ReturnType<typeof getAssetById>>[];

  const coverAsset = project.coverImageId
    ? getAssetById(project.coverImageId)
    : undefined;

  const handleSave = () => {
    updateProject(project.id, {
      name: editName.trim() || project.name,
      description: editDesc.trim(),
      sunoSongTitle: editSunoTitle.trim(),
      sunoUrl: editSunoUrl.trim(),
    });
    setEditMode(false);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  };

  const handleDelete = () => {
    Alert.alert(
      "プロジェクトを削除",
      `「${project.name}」を削除しますか？\n（画像は削除されません）`,
      [
        { text: "キャンセル", style: "cancel" },
        {
          text: "削除",
          style: "destructive",
          onPress: () => {
            deleteProject(project.id);
            router.back();
          },
        },
      ]
    );
  };

  const handleRemoveImage = (imageId: string) => {
    Alert.alert(
      "画像を外す",
      "この画像をプロジェクトから外しますか？",
      [
        { text: "キャンセル", style: "cancel" },
        {
          text: "外す",
          onPress: () => removeImageFromProject(project.id, imageId),
        },
      ]
    );
  };

  const handleSetCover = (imageId: string) => {
    updateProject(project.id, { coverImageId: imageId });
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  const handleOpenSuno = () => {
    if (project.sunoUrl) {
      Linking.openURL(project.sunoUrl);
    } else {
      Linking.openURL("https://suno.com");
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View
        style={[
          styles.topBar,
          {
            paddingTop: Platform.OS === "web" ? 67 + 12 : insets.top + 12,
            borderBottomColor: colors.border,
          },
        ]}
      >
        <TouchableOpacity
          onPress={() => router.back()}
          style={styles.backBtn}
        >
          <Ionicons name="chevron-back" size={22} color={colors.foreground} />
        </TouchableOpacity>
        <View style={styles.topActions}>
          {editMode ? (
            <>
              <TouchableOpacity
                onPress={() => setEditMode(false)}
                style={[styles.topBtn, { borderColor: colors.border }]}
              >
                <Text style={[styles.topBtnText, { color: colors.foreground }]}>
                  キャンセル
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={handleSave}
                style={[styles.topBtn, { backgroundColor: colors.primary, borderColor: colors.primary }]}
              >
                <Text style={[styles.topBtnText, { color: "#fff" }]}>
                  保存
                </Text>
              </TouchableOpacity>
            </>
          ) : (
            <>
              <TouchableOpacity
                onPress={() => setEditMode(true)}
                style={styles.iconBtn}
              >
                <Ionicons name="pencil" size={18} color={colors.mutedForeground} />
              </TouchableOpacity>
              <TouchableOpacity onPress={handleDelete} style={styles.iconBtn}>
                <Ionicons name="trash-outline" size={18} color={colors.destructive} />
              </TouchableOpacity>
            </>
          )}
        </View>
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        {coverAsset && (
          <Image
            source={{ uri: coverAsset.uri }}
            style={styles.coverImage}
            contentFit="cover"
          />
        )}
        {!coverAsset && (
          <View style={[styles.coverPlaceholder, { backgroundColor: colors.card }]}>
            <MaterialCommunityIcons
              name="music-circle"
              size={64}
              color={colors.primary}
            />
          </View>
        )}

        <View style={styles.info}>
          {editMode ? (
            <View style={styles.editForm}>
              <TextInput
                value={editName}
                onChangeText={setEditName}
                style={[
                  styles.editInput,
                  styles.editNameInput,
                  { color: colors.foreground, borderColor: colors.border, backgroundColor: colors.card },
                ]}
                placeholder="プロジェクト名"
                placeholderTextColor={colors.mutedForeground}
              />
              <TextInput
                value={editSunoTitle}
                onChangeText={setEditSunoTitle}
                style={[
                  styles.editInput,
                  { color: colors.foreground, borderColor: colors.border, backgroundColor: colors.card },
                ]}
                placeholder="Suno曲タイトル"
                placeholderTextColor={colors.mutedForeground}
              />
              <TextInput
                value={editSunoUrl}
                onChangeText={setEditSunoUrl}
                style={[
                  styles.editInput,
                  { color: colors.foreground, borderColor: colors.border, backgroundColor: colors.card },
                ]}
                placeholder="SunoのURL (任意)"
                placeholderTextColor={colors.mutedForeground}
                keyboardType="url"
                autoCapitalize="none"
              />
              <TextInput
                value={editDesc}
                onChangeText={setEditDesc}
                style={[
                  styles.editInput,
                  styles.editTextarea,
                  { color: colors.foreground, borderColor: colors.border, backgroundColor: colors.card },
                ]}
                placeholder="メモ・説明"
                placeholderTextColor={colors.mutedForeground}
                multiline
                textAlignVertical="top"
              />
            </View>
          ) : (
            <>
              <Text style={[styles.projectName, { color: colors.foreground }]}>
                {project.name}
              </Text>
              {project.sunoSongTitle ? (
                <View style={styles.sunoRow}>
                  <MaterialCommunityIcons
                    name="music-note"
                    size={14}
                    color={colors.accent}
                  />
                  <Text style={[styles.sunoTitle, { color: colors.accent }]}>
                    {project.sunoSongTitle}
                  </Text>
                </View>
              ) : null}
              {project.description ? (
                <Text style={[styles.desc, { color: colors.mutedForeground }]}>
                  {project.description}
                </Text>
              ) : null}
              <TouchableOpacity
                onPress={handleOpenSuno}
                style={[styles.sunoBtn, { backgroundColor: colors.primary }]}
              >
                <MaterialCommunityIcons
                  name="music-circle"
                  size={16}
                  color="#fff"
                />
                <Text style={styles.sunoBtnText}>
                  {project.sunoUrl ? "Sunoで開く" : "Suno.comを開く"}
                </Text>
              </TouchableOpacity>
            </>
          )}
        </View>

        <View style={styles.imagesSection}>
          <View style={styles.imagesSectionHeader}>
            <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>
              画像 ({projectImages.length}枚)
            </Text>
          </View>

          {projectImages.length === 0 ? (
            <View style={styles.emptyImages}>
              <Ionicons
                name="images-outline"
                size={40}
                color={colors.mutedForeground}
              />
              <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>
                ライブラリから画像を追加してください
              </Text>
            </View>
          ) : (
            <View style={styles.imageGrid}>
              {projectImages.map((asset) => (
                <TouchableOpacity
                  key={asset.id}
                  onLongPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                    Alert.alert("画像の操作", "", [
                      {
                        text: "カバーに設定",
                        onPress: () => handleSetCover(asset.id),
                      },
                      {
                        text: "プロジェクトから外す",
                        style: "destructive",
                        onPress: () => handleRemoveImage(asset.id),
                      },
                      { text: "キャンセル", style: "cancel" },
                    ]);
                  }}
                  style={[
                    styles.gridCell,
                    project.coverImageId === asset.id && {
                      borderColor: colors.primary,
                      borderWidth: 2,
                    },
                  ]}
                >
                  <Image
                    source={{ uri: asset.uri }}
                    style={styles.gridImage}
                    contentFit="cover"
                  />
                  {project.coverImageId === asset.id && (
                    <View
                      style={[
                        styles.coverBadge,
                        { backgroundColor: colors.primary },
                      ]}
                    >
                      <Text style={styles.coverBadgeText}>カバー</Text>
                    </View>
                  )}
                </TouchableOpacity>
              ))}
            </View>
          )}
        </View>

        <View style={{ height: Platform.OS === "web" ? 34 : insets.bottom + 20 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  notFound: {
    textAlign: "center",
    marginTop: 200,
    fontSize: 16,
  },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  backBtn: {
    padding: 4,
  },
  topActions: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
    gap: 8,
  },
  topBtn: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1,
  },
  topBtnText: {
    fontSize: 13,
    fontFamily: "Inter_600SemiBold",
  },
  iconBtn: {
    padding: 8,
  },
  coverImage: {
    width: "100%",
    height: 240,
  },
  coverPlaceholder: {
    width: "100%",
    height: 180,
    alignItems: "center",
    justifyContent: "center",
  },
  info: {
    padding: 16,
    gap: 8,
  },
  projectName: {
    fontSize: 22,
    fontFamily: "Inter_700Bold",
  },
  sunoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  sunoTitle: {
    fontSize: 14,
    fontFamily: "Inter_500Medium",
  },
  desc: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    lineHeight: 20,
  },
  sunoBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    alignSelf: "flex-start",
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
    marginTop: 4,
  },
  sunoBtnText: {
    color: "#fff",
    fontSize: 14,
    fontFamily: "Inter_600SemiBold",
  },
  editForm: {
    gap: 10,
  },
  editInput: {
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 11,
    fontSize: 15,
    fontFamily: "Inter_400Regular",
  },
  editNameInput: {
    fontSize: 18,
    fontFamily: "Inter_700Bold",
  },
  editTextarea: {
    minHeight: 80,
  },
  imagesSection: {
    padding: 16,
    paddingTop: 8,
  },
  imagesSectionHeader: {
    marginBottom: 10,
  },
  sectionLabel: {
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
    textTransform: "uppercase",
    letterSpacing: 0.8,
  },
  emptyImages: {
    alignItems: "center",
    justifyContent: "center",
    padding: 32,
    gap: 12,
  },
  emptyText: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
  },
  imageGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: GAP,
  },
  gridCell: {
    width: CELL,
    height: CELL,
    borderRadius: 4,
    overflow: "hidden",
  },
  gridImage: {
    width: "100%",
    height: "100%",
  },
  coverBadge: {
    position: "absolute",
    bottom: 4,
    left: 4,
    borderRadius: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  coverBadgeText: {
    color: "#fff",
    fontSize: 9,
    fontFamily: "Inter_600SemiBold",
  },
});
