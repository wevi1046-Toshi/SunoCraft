import * as Haptics from "expo-haptics";
import * as Sharing from "expo-sharing";
import { Image } from "expo-image";
import { router, useLocalSearchParams } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import React, { useState } from "react";
import {
  Alert,
  Dimensions,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useLibrary } from "@/contexts/LibraryContext";
import { useProjects } from "@/contexts/ProjectContext";
import { useColors } from "@/hooks/useColors";

const { width: SCREEN_W, height: SCREEN_H } = Dimensions.get("window");

export default function PhotoDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const {
    getAssetById,
    toggleFavorite,
    addTag,
    removeTag,
    allTags,
    deleteAssets,
  } = useLibrary();
  const { projects, addImageToProject } = useProjects();

  const asset = getAssetById(id ?? "");
  const [tagModalVisible, setTagModalVisible] = useState(false);
  const [projectModalVisible, setProjectModalVisible] = useState(false);

  if (!asset) {
    return (
      <View
        style={[styles.container, { backgroundColor: colors.background }]}
      >
        <TouchableOpacity
          onPress={() => router.back()}
          style={[styles.backBtn, { top: insets.top + 12 }]}
        >
          <Ionicons name="chevron-back" size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={[styles.notFound, { color: colors.mutedForeground }]}>
          画像が見つかりません
        </Text>
      </View>
    );
  }

  const aspectRatio = asset.width / asset.height;
  const imageWidth = SCREEN_W;
  const imageHeight = Math.min(imageWidth / aspectRatio, SCREEN_H * 0.55);

  const handleShare = async () => {
    if (Platform.OS === "web") return;
    const available = await Sharing.isAvailableAsync();
    if (available) {
      await Sharing.shareAsync(asset.uri);
    }
  };

  const handleDelete = () => {
    Alert.alert("削除の確認", "この画像をライブラリから削除しますか？", [
      { text: "キャンセル", style: "cancel" },
      {
        text: "削除",
        style: "destructive",
        onPress: async () => {
          await deleteAssets([asset.id]);
          router.back();
        },
      },
    ]);
  };

  const formatDate = (ts: number) => {
    const d = new Date(ts);
    return `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日`;
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <TouchableOpacity
        onPress={() => router.back()}
        style={[
          styles.backBtn,
          {
            top: Platform.OS === "web" ? 67 + 12 : insets.top + 12,
            backgroundColor: "rgba(0,0,0,0.5)",
          },
        ]}
      >
        <Ionicons name="chevron-back" size={22} color="#fff" />
      </TouchableOpacity>

      <View style={styles.actionsBtnGroup}>
        <TouchableOpacity
          onPress={() => {
            toggleFavorite(asset.id);
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          }}
          style={[
            styles.actionCircleBtn,
            { backgroundColor: "rgba(0,0,0,0.5)" },
          ]}
        >
          <Ionicons
            name={asset.isFavorite ? "heart" : "heart-outline"}
            size={20}
            color={asset.isFavorite ? "#ef4444" : "#fff"}
          />
        </TouchableOpacity>
        {Platform.OS !== "web" && (
          <TouchableOpacity
            onPress={handleShare}
            style={[
              styles.actionCircleBtn,
              { backgroundColor: "rgba(0,0,0,0.5)" },
            ]}
          >
            <Ionicons name="share-outline" size={20} color="#fff" />
          </TouchableOpacity>
        )}
        <TouchableOpacity
          onPress={handleDelete}
          style={[
            styles.actionCircleBtn,
            { backgroundColor: "rgba(0,0,0,0.5)" },
          ]}
        >
          <Ionicons name="trash-outline" size={20} color="#ef4444" />
        </TouchableOpacity>
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        <Image
          source={{ uri: asset.uri }}
          style={{ width: imageWidth, height: imageHeight }}
          contentFit="contain"
        />

        <View style={styles.details}>
          <Text
            style={[styles.filename, { color: colors.foreground }]}
            numberOfLines={2}
          >
            {asset.filename}
          </Text>

          <View style={styles.metaRow}>
            <MetaBadge
              icon="calendar"
              label={formatDate(asset.creationTime)}
              color={colors}
            />
            <MetaBadge
              icon="crop"
              label={`${asset.width} × ${asset.height}`}
              color={colors}
            />
          </View>

          <View style={styles.sectionRow}>
            <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>
              タグ
            </Text>
            <TouchableOpacity
              onPress={() => setTagModalVisible(true)}
              style={[styles.addChip, { borderColor: colors.border }]}
            >
              <Ionicons name="add" size={13} color={colors.accent} />
              <Text style={[styles.addChipText, { color: colors.accent }]}>
                追加
              </Text>
            </TouchableOpacity>
          </View>

          <View style={styles.tags}>
            {asset.tags.length === 0 ? (
              <Text style={[styles.emptyTagText, { color: colors.mutedForeground }]}>
                タグなし
              </Text>
            ) : (
              asset.tags.map((tag) => (
                <TouchableOpacity
                  key={tag}
                  onPress={() => {
                    Alert.alert("タグを削除", `「${tag}」を削除しますか？`, [
                      { text: "キャンセル", style: "cancel" },
                      {
                        text: "削除",
                        onPress: () => removeTag(asset.id, tag),
                      },
                    ]);
                  }}
                  style={[
                    styles.tagChip,
                    { backgroundColor: colors.primary + "22", borderColor: colors.primary },
                  ]}
                >
                  <Ionicons name="pricetag" size={11} color={colors.primary} />
                  <Text style={[styles.tagChipText, { color: colors.primary }]}>
                    {tag}
                  </Text>
                  <Ionicons name="close" size={10} color={colors.primary} />
                </TouchableOpacity>
              ))
            )}
          </View>

          <View style={styles.sectionRow}>
            <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>
              プロジェクト
            </Text>
            <TouchableOpacity
              onPress={() => setProjectModalVisible(true)}
              style={[styles.addChip, { borderColor: colors.border }]}
            >
              <Ionicons name="add" size={13} color={colors.primary} />
              <Text style={[styles.addChipText, { color: colors.primary }]}>
                追加
              </Text>
            </TouchableOpacity>
          </View>

          {asset.projectIds.length === 0 ? (
            <Text style={[styles.emptyTagText, { color: colors.mutedForeground }]}>
              未割り当て
            </Text>
          ) : (
            <View style={styles.tags}>
              {asset.projectIds.map((pid) => {
                const proj = projects.find((p) => p.id === pid);
                return proj ? (
                  <View
                    key={pid}
                    style={[
                      styles.tagChip,
                      {
                        backgroundColor: colors.accent + "22",
                        borderColor: colors.accent,
                      },
                    ]}
                  >
                    <Ionicons name="folder" size={11} color={colors.accent} />
                    <Text
                      style={[styles.tagChipText, { color: colors.accent }]}
                    >
                      {proj.name}
                    </Text>
                  </View>
                ) : null;
              })}
            </View>
          )}
        </View>

        <View
          style={{ height: Platform.OS === "web" ? 34 : insets.bottom + 20 }}
        />
      </ScrollView>

      <Modal
        visible={tagModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setTagModalVisible(false)}
      >
        <TouchableOpacity
          style={styles.backdrop}
          activeOpacity={1}
          onPress={() => setTagModalVisible(false)}
        />
        <View
          style={[
            styles.sheet,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}
        >
          <Text style={[styles.sheetTitle, { color: colors.foreground }]}>
            タグを選択
          </Text>
          <ScrollView>
            {allTags.map((tag) => {
              const isAdded = asset.tags.includes(tag);
              return (
                <TouchableOpacity
                  key={tag}
                  onPress={() => {
                    if (isAdded) removeTag(asset.id, tag);
                    else addTag(asset.id, tag);
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  }}
                  style={[
                    styles.sheetRow,
                    { borderBottomColor: colors.border },
                  ]}
                >
                  <Ionicons
                    name="pricetag"
                    size={14}
                    color={isAdded ? colors.primary : colors.accent}
                  />
                  <Text style={[styles.sheetRowText, { color: colors.foreground }]}>
                    {tag}
                  </Text>
                  {isAdded && (
                    <Ionicons name="checkmark" size={16} color={colors.primary} />
                  )}
                </TouchableOpacity>
              );
            })}
          </ScrollView>
          <TouchableOpacity
            onPress={() => setTagModalVisible(false)}
            style={[styles.doneBtn, { backgroundColor: colors.primary }]}
          >
            <Text style={styles.doneBtnText}>完了</Text>
          </TouchableOpacity>
        </View>
      </Modal>

      <Modal
        visible={projectModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setProjectModalVisible(false)}
      >
        <TouchableOpacity
          style={styles.backdrop}
          activeOpacity={1}
          onPress={() => setProjectModalVisible(false)}
        />
        <View
          style={[
            styles.sheet,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}
        >
          <Text style={[styles.sheetTitle, { color: colors.foreground }]}>
            プロジェクトを選択
          </Text>
          {projects.length === 0 ? (
            <Text
              style={[styles.emptyTagText, { color: colors.mutedForeground, textAlign: "center", padding: 32 }]}
            >
              プロジェクトがありません
            </Text>
          ) : (
            <ScrollView>
              {projects.map((proj) => {
                const isAdded = asset.projectIds.includes(proj.id);
                return (
                  <TouchableOpacity
                    key={proj.id}
                    onPress={() => {
                      addImageToProject(proj.id, asset.id);
                      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    }}
                    style={[
                      styles.sheetRow,
                      { borderBottomColor: colors.border },
                    ]}
                  >
                    <Ionicons
                      name="folder"
                      size={14}
                      color={isAdded ? colors.primary : colors.mutedForeground}
                    />
                    <Text
                      style={[styles.sheetRowText, { color: colors.foreground }]}
                    >
                      {proj.name}
                    </Text>
                    {isAdded && (
                      <Ionicons
                        name="checkmark"
                        size={16}
                        color={colors.primary}
                      />
                    )}
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          )}
          <TouchableOpacity
            onPress={() => setProjectModalVisible(false)}
            style={[styles.doneBtn, { backgroundColor: colors.primary }]}
          >
            <Text style={styles.doneBtnText}>完了</Text>
          </TouchableOpacity>
        </View>
      </Modal>
    </View>
  );
}

function MetaBadge({
  icon,
  label,
  color,
}: {
  icon: string;
  label: string;
  color: ReturnType<typeof import("@/hooks/useColors").useColors>;
}) {
  return (
    <View
      style={[
        styles.metaBadge,
        { backgroundColor: color.secondary, borderColor: color.border },
      ]}
    >
      <Ionicons name={icon as any} size={11} color={color.mutedForeground} />
      <Text style={[styles.metaBadgeText, { color: color.mutedForeground }]}>
        {label}
      </Text>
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
  backBtn: {
    position: "absolute",
    left: 16,
    zIndex: 10,
    borderRadius: 20,
    padding: 8,
  },
  actionsBtnGroup: {
    position: "absolute",
    right: 16,
    top: 0,
    zIndex: 10,
    gap: 8,
    paddingTop: 60,
  },
  actionCircleBtn: {
    borderRadius: 20,
    padding: 9,
  },
  details: {
    padding: 16,
    gap: 12,
  },
  filename: {
    fontSize: 16,
    fontFamily: "Inter_600SemiBold",
  },
  metaRow: {
    flexDirection: "row",
    gap: 8,
  },
  metaBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
    borderWidth: 1,
  },
  metaBadgeText: {
    fontSize: 11,
    fontFamily: "Inter_400Regular",
  },
  sectionRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  sectionLabel: {
    fontSize: 12,
    fontFamily: "Inter_600SemiBold",
    textTransform: "uppercase",
    letterSpacing: 0.8,
    flex: 1,
  },
  addChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
    borderWidth: 1,
  },
  addChipText: {
    fontSize: 12,
    fontFamily: "Inter_500Medium",
  },
  tags: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
  },
  tagChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
    borderWidth: 1,
  },
  tagChipText: {
    fontSize: 12,
    fontFamily: "Inter_500Medium",
  },
  emptyTagText: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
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
    maxHeight: "60%",
  },
  sheetTitle: {
    fontSize: 17,
    fontFamily: "Inter_700Bold",
    textAlign: "center",
    marginBottom: 12,
  },
  sheetRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  sheetRowText: {
    flex: 1,
    fontSize: 15,
    fontFamily: "Inter_400Regular",
  },
  doneBtn: {
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: "center",
    marginTop: 16,
  },
  doneBtnText: {
    color: "#fff",
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
  },
});
