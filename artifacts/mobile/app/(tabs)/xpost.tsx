import * as Clipboard from "expo-clipboard";
import * as Haptics from "expo-haptics";
import * as Sharing from "expo-sharing";
import { Image } from "expo-image";
import { Ionicons } from "@expo/vector-icons";
import React, { useState } from "react";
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
  Dimensions,
  Linking,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useLibrary } from "@/contexts/LibraryContext";
import { useProjects, XTemplate } from "@/contexts/ProjectContext";
import { useColors } from "@/hooks/useColors";

const { width: SCREEN_W } = Dimensions.get("window");

const CHAR_LIMIT = 280;

export default function XPostScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { assets, permissionStatus } = useLibrary();
  const { templates, createTemplate, deleteTemplate, updateTemplate } =
    useProjects();

  const [postText, setPostText] = useState("");
  const [selectedImageIds, setSelectedImageIds] = useState<string[]>([]);
  const [imagePickerVisible, setImagePickerVisible] = useState(false);
  const [templateModalVisible, setTemplateModalVisible] = useState(false);
  const [editTemplateId, setEditTemplateId] = useState<string | null>(null);
  const [templateName, setTemplateName] = useState("");
  const [templateContent, setTemplateContent] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const remaining = CHAR_LIMIT - postText.length;
  const selectedAssets = selectedImageIds
    .map((id) => assets.find((a) => a.id === id))
    .filter(Boolean) as typeof assets;

  const toggleImage = (id: string) => {
    setSelectedImageIds((prev) =>
      prev.includes(id)
        ? prev.filter((i) => i !== id)
        : prev.length < 4
        ? [...prev, id]
        : prev
    );
  };

  const handleApplyTemplate = (tpl: XTemplate) => {
    setPostText(tpl.content);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  const handleCopyTemplate = async (tpl: XTemplate) => {
    await Clipboard.setStringAsync(tpl.content);
    setCopiedId(tpl.id);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleShare = async () => {
    if (Platform.OS === "web") {
      Alert.alert("シェア", "Webではシェア機能が制限されています");
      return;
    }
    if (selectedAssets.length === 0 && !postText.trim()) {
      Alert.alert("エラー", "投稿文か画像を選択してください");
      return;
    }
    try {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      if (selectedAssets.length > 0) {
        const shareAvailable = await Sharing.isAvailableAsync();
        if (shareAvailable) {
          await Sharing.shareAsync(selectedAssets[0].uri, {
            dialogTitle: "X(Twitter)に投稿",
            mimeType: "image/jpeg",
          });
        }
      } else {
        const url = `twitter://post?message=${encodeURIComponent(postText)}`;
        const canOpen = await Linking.canOpenURL(url);
        if (canOpen) {
          await Linking.openURL(url);
        } else {
          await Linking.openURL(
            `https://twitter.com/intent/tweet?text=${encodeURIComponent(postText)}`
          );
        }
      }
    } catch {
      Alert.alert("エラー", "シェアに失敗しました");
    }
  };

  const handleOpenXApp = async () => {
    const url = `twitter://post?message=${encodeURIComponent(postText)}`;
    const canOpen = await Linking.canOpenURL(url);
    if (canOpen) {
      await Linking.openURL(url);
    } else {
      await Linking.openURL(
        `https://twitter.com/intent/tweet?text=${encodeURIComponent(postText)}`
      );
    }
  };

  const handleCopyText = async () => {
    if (!postText.trim()) return;
    await Clipboard.setStringAsync(postText);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    Alert.alert("コピー完了", "投稿文をコピーしました");
  };

  const openNewTemplate = () => {
    setEditTemplateId(null);
    setTemplateName("");
    setTemplateContent("");
    setTemplateModalVisible(true);
  };

  const openEditTemplate = (tpl: XTemplate) => {
    setEditTemplateId(tpl.id);
    setTemplateName(tpl.name);
    setTemplateContent(tpl.content);
    setTemplateModalVisible(true);
  };

  const handleSaveTemplate = () => {
    if (!templateName.trim() || !templateContent.trim()) return;
    if (editTemplateId) {
      updateTemplate(editTemplateId, {
        name: templateName.trim(),
        content: templateContent.trim(),
      });
    } else {
      createTemplate(templateName.trim(), templateContent.trim());
    }
    setTemplateModalVisible(false);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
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
        <Text style={[styles.headerTitle, { color: colors.foreground }]}>
          X 投稿
        </Text>
        <TouchableOpacity
          onPress={openNewTemplate}
          style={[styles.headerBtn, { borderColor: colors.border }]}
        >
          <Ionicons name="add" size={16} color={colors.accent} />
          <Text style={[styles.headerBtnText, { color: colors.accent }]}>
            テンプレート
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.content,
          Platform.OS === "web" && { paddingBottom: 34 },
        ]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={[styles.composeBox, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <TextInput
            value={postText}
            onChangeText={setPostText}
            placeholder="投稿文を入力..."
            placeholderTextColor={colors.mutedForeground}
            multiline
            maxLength={CHAR_LIMIT}
            style={[styles.composeInput, { color: colors.foreground }]}
            textAlignVertical="top"
          />
          <View style={styles.composeFooter}>
            <TouchableOpacity
              onPress={handleCopyText}
              style={[styles.copyTextBtn, { borderColor: colors.border }]}
            >
              <Ionicons name="copy-outline" size={14} color={colors.mutedForeground} />
              <Text style={[styles.copyTextBtnText, { color: colors.mutedForeground }]}>
                コピー
              </Text>
            </TouchableOpacity>
            <Text
              style={[
                styles.charCount,
                {
                  color:
                    remaining < 30
                      ? remaining < 0
                        ? colors.destructive
                        : colors.warning
                      : colors.mutedForeground,
                },
              ]}
            >
              {remaining}
            </Text>
          </View>
        </View>

        {selectedAssets.length > 0 && (
          <View style={styles.selectedImages}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View style={styles.imageRow}>
                {selectedAssets.map((asset) => (
                  <View key={asset.id} style={styles.selectedImageWrap}>
                    <Image
                      source={{ uri: asset.uri }}
                      style={styles.selectedImage}
                      contentFit="cover"
                    />
                    <TouchableOpacity
                      onPress={() => toggleImage(asset.id)}
                      style={[
                        styles.removeImageBtn,
                        { backgroundColor: "rgba(0,0,0,0.6)" },
                      ]}
                    >
                      <Ionicons name="close" size={12} color="#fff" />
                    </TouchableOpacity>
                  </View>
                ))}
                {selectedImageIds.length < 4 && (
                  <TouchableOpacity
                    onPress={() => setImagePickerVisible(true)}
                    style={[
                      styles.addImageBtn,
                      {
                        backgroundColor: colors.secondary,
                        borderColor: colors.border,
                      },
                    ]}
                  >
                    <Ionicons
                      name="add"
                      size={24}
                      color={colors.mutedForeground}
                    />
                  </TouchableOpacity>
                )}
              </View>
            </ScrollView>
          </View>
        )}

        <View style={styles.actions}>
          {selectedImageIds.length === 0 && permissionStatus === "granted" && (
            <TouchableOpacity
              onPress={() => setImagePickerVisible(true)}
              style={[
                styles.actionBtn,
                {
                  backgroundColor: colors.secondary,
                  borderColor: colors.border,
                },
              ]}
            >
              <Ionicons name="image" size={18} color={colors.mutedForeground} />
              <Text style={[styles.actionBtnText, { color: colors.mutedForeground }]}>
                画像を選択 (最大4枚)
              </Text>
            </TouchableOpacity>
          )}
        </View>

        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.mutedForeground }]}>
            テンプレート
          </Text>
          {templates.map((tpl) => {
            const isCopied = copiedId === tpl.id;
            return (
              <View
                key={tpl.id}
                style={[
                  styles.templateCard,
                  {
                    backgroundColor: colors.card,
                    borderColor: colors.border,
                  },
                ]}
              >
                <View style={styles.templateMain}>
                  <View style={styles.templateHeader}>
                    <Text
                      style={[styles.templateName, { color: colors.foreground }]}
                    >
                      {tpl.name}
                    </Text>
                    <TouchableOpacity
                      onPress={() => openEditTemplate(tpl)}
                      style={styles.templateEditBtn}
                    >
                      <Ionicons
                        name="pencil"
                        size={13}
                        color={colors.mutedForeground}
                      />
                    </TouchableOpacity>
                  </View>
                  <Text
                    style={[styles.templateContent, { color: colors.mutedForeground }]}
                    numberOfLines={2}
                  >
                    {tpl.content}
                  </Text>
                </View>
                <View style={[styles.templateActions, { borderTopColor: colors.border }]}>
                  <TouchableOpacity
                    style={[
                      styles.templateActionBtn,
                      {
                        backgroundColor: isCopied
                          ? colors.success + "22"
                          : colors.secondary,
                        borderRightColor: colors.border,
                      },
                    ]}
                    onPress={() => handleCopyTemplate(tpl)}
                  >
                    <Ionicons
                      name={isCopied ? "checkmark" : "copy-outline"}
                      size={14}
                      color={isCopied ? colors.success : colors.mutedForeground}
                    />
                    <Text
                      style={[
                        styles.templateActionText,
                        { color: isCopied ? colors.success : colors.mutedForeground },
                      ]}
                    >
                      {isCopied ? "コピー済" : "コピー"}
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[
                      styles.templateActionBtn,
                      { backgroundColor: colors.primary + "22" },
                    ]}
                    onPress={() => handleApplyTemplate(tpl)}
                  >
                    <Ionicons name="create-outline" size={14} color={colors.primary} />
                    <Text style={[styles.templateActionText, { color: colors.primary }]}>
                      入力欄に適用
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            );
          })}
        </View>
      </ScrollView>

      <View
        style={[
          styles.postBar,
          {
            backgroundColor: colors.card,
            borderTopColor: colors.border,
            paddingBottom: Platform.OS === "web" ? 34 : insets.bottom + 8,
          },
        ]}
      >
        <TouchableOpacity
          onPress={handleOpenXApp}
          style={[styles.openXBtn, { borderColor: colors.border, backgroundColor: colors.secondary }]}
        >
          <Text style={[styles.openXBtnText, { color: colors.foreground }]}>
            Xアプリで開く
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={handleShare}
          style={[styles.postBtn, { backgroundColor: colors.primary }]}
        >
          <Ionicons name="share-outline" size={18} color="#fff" />
          <Text style={styles.postBtnText}>シェア</Text>
        </TouchableOpacity>
      </View>

      <Modal
        visible={imagePickerVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setImagePickerVisible(false)}
      >
        <TouchableOpacity
          style={styles.backdrop}
          activeOpacity={1}
          onPress={() => setImagePickerVisible(false)}
        />
        <View
          style={[
            styles.sheet,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}
        >
          <Text style={[styles.sheetTitle, { color: colors.foreground }]}>
            画像を選択 ({selectedImageIds.length}/4)
          </Text>
          <FlatList
            data={assets}
            keyExtractor={(item) => item.id}
            numColumns={4}
            style={styles.pickerGrid}
            renderItem={({ item }) => {
              const isSelected = selectedImageIds.includes(item.id);
              return (
                <TouchableOpacity
                  onPress={() => {
                    toggleImage(item.id);
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  }}
                  style={[
                    styles.pickerCell,
                    isSelected && { borderColor: colors.primary, borderWidth: 2 },
                  ]}
                >
                  <Image
                    source={{ uri: item.uri }}
                    style={styles.pickerImage}
                    contentFit="cover"
                  />
                  {isSelected && (
                    <View
                      style={[
                        styles.pickerCheck,
                        { backgroundColor: colors.primary },
                      ]}
                    >
                      <Ionicons name="checkmark" size={10} color="#fff" />
                    </View>
                  )}
                </TouchableOpacity>
              );
            }}
          />
          <TouchableOpacity
            onPress={() => setImagePickerVisible(false)}
            style={[styles.doneBtn, { backgroundColor: colors.primary }]}
          >
            <Text style={styles.doneBtnText}>完了</Text>
          </TouchableOpacity>
        </View>
      </Modal>

      <Modal
        visible={templateModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setTemplateModalVisible(false)}
      >
        <TouchableOpacity
          style={styles.backdrop}
          activeOpacity={1}
          onPress={() => setTemplateModalVisible(false)}
        />
        <View
          style={[
            styles.sheet,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}
        >
          <Text style={[styles.sheetTitle, { color: colors.foreground }]}>
            {editTemplateId ? "テンプレート編集" : "新しいテンプレート"}
          </Text>
          <Text style={[styles.formLabel, { color: colors.mutedForeground }]}>
            テンプレート名
          </Text>
          <TextInput
            value={templateName}
            onChangeText={setTemplateName}
            placeholder="例: 新曲リリース"
            placeholderTextColor={colors.mutedForeground}
            style={[
              styles.formInput,
              {
                color: colors.foreground,
                backgroundColor: colors.secondary,
                borderColor: colors.border,
              },
            ]}
          />
          <Text
            style={[
              styles.formLabel,
              { color: colors.mutedForeground, marginTop: 12 },
            ]}
          >
            テンプレート内容
          </Text>
          <TextInput
            value={templateContent}
            onChangeText={setTemplateContent}
            placeholder="{{変数}}で可変部分を指定できます"
            placeholderTextColor={colors.mutedForeground}
            multiline
            style={[
              styles.formTextarea,
              {
                color: colors.foreground,
                backgroundColor: colors.secondary,
                borderColor: colors.border,
              },
            ]}
            textAlignVertical="top"
          />
          <View style={styles.templateFormActions}>
            {editTemplateId && (
              <TouchableOpacity
                onPress={() => {
                  deleteTemplate(editTemplateId);
                  setTemplateModalVisible(false);
                }}
                style={[styles.deleteBtn, { borderColor: colors.destructive }]}
              >
                <Ionicons
                  name="trash"
                  size={16}
                  color={colors.destructive}
                />
              </TouchableOpacity>
            )}
            <TouchableOpacity
              onPress={() => setTemplateModalVisible(false)}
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
              onPress={handleSaveTemplate}
              style={[styles.saveBtn, { backgroundColor: colors.primary }]}
              disabled={!templateName.trim() || !templateContent.trim()}
            >
              <Text style={styles.saveBtnText}>保存</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const PICKER_CELL = (SCREEN_W - 32) / 4;

const styles = StyleSheet.create({
  container: { flex: 1 },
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
  headerBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 16,
    borderWidth: 1,
  },
  headerBtnText: {
    fontSize: 12,
    fontFamily: "Inter_600SemiBold",
  },
  content: {
    paddingHorizontal: 16,
    paddingBottom: 16,
    gap: 16,
  },
  composeBox: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
  },
  composeInput: {
    fontSize: 15,
    fontFamily: "Inter_400Regular",
    minHeight: 100,
    lineHeight: 22,
  },
  composeFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 8,
  },
  copyTextBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
  },
  copyTextBtnText: {
    fontSize: 11,
    fontFamily: "Inter_500Medium",
  },
  charCount: {
    fontSize: 13,
    fontFamily: "Inter_500Medium",
  },
  selectedImages: {
    marginTop: -8,
  },
  imageRow: {
    flexDirection: "row",
    gap: 8,
    paddingVertical: 4,
  },
  selectedImageWrap: {
    position: "relative",
  },
  selectedImage: {
    width: 80,
    height: 80,
    borderRadius: 8,
  },
  removeImageBtn: {
    position: "absolute",
    top: 4,
    right: 4,
    borderRadius: 8,
    padding: 3,
  },
  addImageBtn: {
    width: 80,
    height: 80,
    borderRadius: 8,
    borderWidth: 1,
    borderStyle: "dashed",
    alignItems: "center",
    justifyContent: "center",
  },
  actions: {
    gap: 8,
  },
  actionBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
  },
  actionBtnText: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
  },
  section: {
    gap: 10,
  },
  sectionTitle: {
    fontSize: 12,
    fontFamily: "Inter_600SemiBold",
    textTransform: "uppercase",
    letterSpacing: 0.8,
  },
  templateCard: {
    borderRadius: 12,
    borderWidth: 1,
    overflow: "hidden",
  },
  templateMain: {
    padding: 14,
  },
  templateHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 6,
  },
  templateName: {
    fontSize: 14,
    fontFamily: "Inter_600SemiBold",
    flex: 1,
  },
  templateEditBtn: {
    padding: 4,
  },
  templateContent: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    lineHeight: 18,
  },
  templateActions: {
    flexDirection: "row",
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  templateActionBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 10,
  },
  templateActionText: {
    fontSize: 12,
    fontFamily: "Inter_600SemiBold",
  },
  postBar: {
    flexDirection: "row",
    gap: 10,
    paddingHorizontal: 16,
    paddingTop: 12,
    borderTopWidth: 1,
  },
  openXBtn: {
    flex: 1,
    borderRadius: 12,
    borderWidth: 1,
    paddingVertical: 14,
    alignItems: "center",
  },
  openXBtnText: {
    fontSize: 14,
    fontFamily: "Inter_600SemiBold",
  },
  postBtn: {
    flex: 1,
    borderRadius: 12,
    paddingVertical: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  postBtnText: {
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
    maxHeight: "75%",
  },
  sheetTitle: {
    fontSize: 17,
    fontFamily: "Inter_700Bold",
    textAlign: "center",
    marginBottom: 16,
  },
  pickerGrid: {
    maxHeight: 320,
  },
  pickerCell: {
    width: PICKER_CELL,
    height: PICKER_CELL,
    borderRadius: 4,
    overflow: "hidden",
    margin: 1,
  },
  pickerImage: {
    width: "100%",
    height: "100%",
  },
  pickerCheck: {
    position: "absolute",
    top: 4,
    right: 4,
    borderRadius: 8,
    padding: 3,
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
  formLabel: {
    fontSize: 12,
    fontFamily: "Inter_500Medium",
    marginBottom: 6,
  },
  formInput: {
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 11,
    fontSize: 14,
    fontFamily: "Inter_400Regular",
  },
  formTextarea: {
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 11,
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    minHeight: 120,
  },
  templateFormActions: {
    flexDirection: "row",
    gap: 10,
    marginTop: 16,
  },
  deleteBtn: {
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  cancelBtn: {
    flex: 1,
    borderRadius: 10,
    borderWidth: 1,
    paddingVertical: 13,
    alignItems: "center",
  },
  cancelBtnText: {
    fontSize: 14,
    fontFamily: "Inter_600SemiBold",
  },
  saveBtn: {
    flex: 1,
    borderRadius: 10,
    paddingVertical: 13,
    alignItems: "center",
  },
  saveBtnText: {
    color: "#fff",
    fontSize: 14,
    fontFamily: "Inter_600SemiBold",
  },
});
