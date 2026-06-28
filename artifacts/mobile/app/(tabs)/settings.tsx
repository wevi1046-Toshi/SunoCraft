import * as Haptics from "expo-haptics";
import { Ionicons } from "@expo/vector-icons";
import React, { useState } from "react";
import {
  Alert,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useLibrary } from "@/contexts/LibraryContext";
import { useProjects } from "@/contexts/ProjectContext";
import { useColors } from "@/hooks/useColors";

export default function SettingsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { allTags, addGlobalTag, removeGlobalTag, assets, detectDuplicates, duplicateGroups } =
    useLibrary();
  const { projects } = useProjects();
  const [tagModalVisible, setTagModalVisible] = useState(false);
  const [newTagInput, setNewTagInput] = useState("");

  const handleAddTag = () => {
    if (!newTagInput.trim()) return;
    addGlobalTag(newTagInput.trim());
    setNewTagInput("");
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  };

  const handleDeleteTag = (tag: string) => {
    Alert.alert("タグを削除", `「${tag}」タグを削除しますか？`, [
      { text: "キャンセル", style: "cancel" },
      {
        text: "削除",
        style: "destructive",
        onPress: () => removeGlobalTag(tag),
      },
    ]);
  };

  const Section = ({
    title,
    children,
  }: {
    title: string;
    children: React.ReactNode;
  }) => (
    <View style={styles.section}>
      <Text style={[styles.sectionTitle, { color: colors.mutedForeground }]}>
        {title}
      </Text>
      <View
        style={[
          styles.sectionCard,
          { backgroundColor: colors.card, borderColor: colors.border },
        ]}
      >
        {children}
      </View>
    </View>
  );

  const Row = ({
    icon,
    iconColor,
    label,
    value,
    onPress,
    destructive,
    last,
  }: {
    icon: string;
    iconColor: string;
    label: string;
    value?: string;
    onPress?: () => void;
    destructive?: boolean;
    last?: boolean;
  }) => (
    <TouchableOpacity
      onPress={onPress}
      disabled={!onPress}
      style={[
        styles.row,
        !last && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
      ]}
    >
      <View
        style={[styles.iconWrap, { backgroundColor: iconColor + "22" }]}
      >
        <Ionicons name={icon as any} size={16} color={iconColor} />
      </View>
      <Text
        style={[
          styles.rowLabel,
          { color: destructive ? colors.destructive : colors.foreground },
        ]}
      >
        {label}
      </Text>
      {value !== undefined && (
        <Text style={[styles.rowValue, { color: colors.mutedForeground }]}>
          {value}
        </Text>
      )}
      {onPress && (
        <Ionicons
          name="chevron-forward"
          size={14}
          color={colors.mutedForeground}
        />
      )}
    </TouchableOpacity>
  );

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
      <Text style={[styles.headerTitle, { color: colors.foreground }]}>
        設定
      </Text>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.content,
          Platform.OS === "web" && { paddingBottom: 34 },
        ]}
      >
        <Section title="概要">
          <Row
            icon="images"
            iconColor={colors.primary}
            label="総画像数"
            value={`${assets.length}枚`}
            last={false}
          />
          <Row
            icon="folder"
            iconColor={colors.accent}
            label="プロジェクト数"
            value={`${projects.length}件`}
            last={false}
          />
          <Row
            icon="pricetag"
            iconColor={colors.success}
            label="タグ数"
            value={`${allTags.length}個`}
            last
          />
        </Section>

        <Section title="タグ管理">
          <Row
            icon="pricetag"
            iconColor={colors.success}
            label="タグを管理"
            value={`${allTags.length}個`}
            onPress={() => setTagModalVisible(true)}
            last
          />
        </Section>

        <Section title="重複検出">
          <Row
            icon="copy"
            iconColor={colors.warning}
            label="重複画像を検出"
            value={
              duplicateGroups.length > 0
                ? `${duplicateGroups.length}組`
                : "未検出"
            }
            onPress={() => {
              detectDuplicates();
              Haptics.notificationAsync(
                Haptics.NotificationFeedbackType.Success
              );
              Alert.alert(
                "検出完了",
                duplicateGroups.length > 0
                  ? `${duplicateGroups.length}組の重複候補が見つかりました。ライブラリで確認してください。`
                  : "重複画像は見つかりませんでした。"
              );
            }}
            last
          />
        </Section>

        <Section title="アプリ情報">
          <Row
            icon="information-circle"
            iconColor={colors.primary}
            label="バージョン"
            value="1.0.0"
            last={false}
          />
          <Row
            icon="musical-notes"
            iconColor="#1DB954"
            label="Suno連携について"
            onPress={() => {
              Alert.alert(
                "Suno連携",
                "プロジェクト機能でSunoの楽曲ごとにジャケット画像を管理できます。\n\nSuno AIのURLをプロジェクトに登録することで、制作素材を整理できます。"
              );
            }}
            last={false}
          />
          <Row
            icon="logo-twitter"
            iconColor="#1D9BF0"
            label="X連携について"
            onPress={() => {
              Alert.alert(
                "X(Twitter)連携",
                "X投稿タブから、選択した画像とテンプレートを使って投稿を準備できます。\n\nXアプリがインストールされている場合は直接アプリを開けます。"
              );
            }}
            last
          />
        </Section>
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
            タグ管理
          </Text>
          <View style={styles.addTagRow}>
            <TextInput
              value={newTagInput}
              onChangeText={setNewTagInput}
              placeholder="新しいタグ名"
              placeholderTextColor={colors.mutedForeground}
              style={[
                styles.addTagInput,
                {
                  color: colors.foreground,
                  backgroundColor: colors.secondary,
                  borderColor: colors.border,
                },
              ]}
              onSubmitEditing={handleAddTag}
            />
            <TouchableOpacity
              onPress={handleAddTag}
              style={[styles.addTagBtn, { backgroundColor: colors.primary }]}
              disabled={!newTagInput.trim()}
            >
              <Ionicons name="add" size={20} color="#fff" />
            </TouchableOpacity>
          </View>
          <ScrollView style={styles.tagScrollList}>
            {allTags.map((tag) => (
              <View
                key={tag}
                style={[
                  styles.tagRow,
                  { borderBottomColor: colors.border },
                ]}
              >
                <Ionicons name="pricetag" size={14} color={colors.accent} />
                <Text style={[styles.tagRowText, { color: colors.foreground }]}>
                  {tag}
                </Text>
                <TouchableOpacity
                  onPress={() => handleDeleteTag(tag)}
                  style={styles.tagDeleteBtn}
                >
                  <Ionicons
                    name="trash-outline"
                    size={16}
                    color={colors.destructive}
                  />
                </TouchableOpacity>
              </View>
            ))}
          </ScrollView>
          <TouchableOpacity
            onPress={() => setTagModalVisible(false)}
            style={[styles.closeBtn, { backgroundColor: colors.secondary, borderColor: colors.border }]}
          >
            <Text style={[styles.closeBtnText, { color: colors.foreground }]}>
              閉じる
            </Text>
          </TouchableOpacity>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 24,
    fontFamily: "Inter_700Bold",
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  content: {
    paddingHorizontal: 16,
    paddingBottom: 16,
    gap: 24,
  },
  section: {
    gap: 8,
  },
  sectionTitle: {
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
    textTransform: "uppercase",
    letterSpacing: 0.8,
    paddingHorizontal: 4,
  },
  sectionCard: {
    borderRadius: 14,
    borderWidth: 1,
    overflow: "hidden",
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 14,
  },
  iconWrap: {
    width: 30,
    height: 30,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  rowLabel: {
    flex: 1,
    fontSize: 15,
    fontFamily: "Inter_400Regular",
  },
  rowValue: {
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
    maxHeight: "70%",
  },
  sheetTitle: {
    fontSize: 17,
    fontFamily: "Inter_700Bold",
    textAlign: "center",
    marginBottom: 16,
  },
  addTagRow: {
    flexDirection: "row",
    gap: 10,
    marginBottom: 12,
  },
  addTagInput: {
    flex: 1,
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 11,
    fontSize: 14,
    fontFamily: "Inter_400Regular",
  },
  addTagBtn: {
    borderRadius: 10,
    paddingHorizontal: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  tagScrollList: {
    maxHeight: 300,
  },
  tagRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 13,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  tagRowText: {
    flex: 1,
    fontSize: 14,
    fontFamily: "Inter_400Regular",
  },
  tagDeleteBtn: {
    padding: 4,
  },
  closeBtn: {
    borderRadius: 12,
    borderWidth: 1,
    paddingVertical: 14,
    alignItems: "center",
    marginTop: 16,
  },
  closeBtnText: {
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
  },
});
