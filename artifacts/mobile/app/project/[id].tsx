import * as Haptics from "expo-haptics";
import * as ImagePicker from "expo-image-picker";
import { Image } from "expo-image";
import { router, useLocalSearchParams } from "expo-router";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import React, { useState, useMemo } from "react";
import {
  Alert,
  Dimensions,
  Linking,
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

import { useLibrary } from "@/contexts/LibraryContext";
import { useProjects, ProjectStatus, StatRecord } from "@/contexts/ProjectContext";
import { useColors } from "@/hooks/useColors";

const { width: SCREEN_W } = Dimensions.get("window");
const COLS = 3;
const GAP = 2;
const CELL = (SCREEN_W - GAP * (COLS + 1)) / COLS;

const STATUS_OPTIONS: { key: ProjectStatus; label: string; color: string; icon: string }[] = [
  { key: "drafting", label: "制作中", color: "#f59e0b", icon: "pencil" },
  { key: "published", label: "公開済み", color: "#22c55e", icon: "checkmark-circle" },
  { key: "completed", label: "完了", color: "#6b7280", icon: "archive" },
];

function formatDate(ts: number) {
  const d = new Date(ts);
  return `${d.getFullYear()}/${String(d.getMonth() + 1).padStart(2, "0")}/${String(d.getDate()).padStart(2, "0")}`;
}

function formatDateShort(ts: number) {
  const d = new Date(ts);
  return `${d.getMonth() + 1}/${d.getDate()}`;
}

function SimpleDatePicker({
  visible,
  value,
  onConfirm,
  onClose,
  title,
  colors,
}: {
  visible: boolean;
  value?: number;
  onConfirm: (ts: number) => void;
  onClose: () => void;
  title: string;
  colors: ReturnType<typeof import("@/hooks/useColors").useColors>;
}) {
  const today = new Date();
  const init = value ? new Date(value) : today;
  const [year, setYear] = useState(init.getFullYear());
  const [month, setMonth] = useState(init.getMonth() + 1);
  const [day, setDay] = useState(init.getDate());

  const daysInMonth = new Date(year, month, 0).getDate();
  const clampedDay = Math.min(day, daysInMonth);

  const handleConfirm = () => {
    const d = new Date(year, month - 1, clampedDay);
    onConfirm(d.getTime());
    onClose();
  };

  const Row = ({
    label,
    val,
    onInc,
    onDec,
    min,
    max,
    unit,
  }: {
    label: string;
    val: number;
    onInc: () => void;
    onDec: () => void;
    min: number;
    max: number;
    unit: string;
  }) => (
    <View style={dpStyles.row}>
      <Text style={[dpStyles.rowLabel, { color: colors.mutedForeground }]}>{label}</Text>
      <View style={dpStyles.stepper}>
        <TouchableOpacity
          onPress={onDec}
          disabled={val <= min}
          style={[dpStyles.stepBtn, { backgroundColor: colors.secondary }]}
        >
          <Ionicons name="remove" size={18} color={val <= min ? colors.muted : colors.foreground} />
        </TouchableOpacity>
        <Text style={[dpStyles.stepVal, { color: colors.foreground }]}>
          {val}
          <Text style={{ color: colors.mutedForeground, fontSize: 13 }}>{unit}</Text>
        </Text>
        <TouchableOpacity
          onPress={onInc}
          disabled={val >= max}
          style={[dpStyles.stepBtn, { backgroundColor: colors.secondary }]}
        >
          <Ionicons name="add" size={18} color={val >= max ? colors.muted : colors.foreground} />
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <TouchableOpacity style={dpStyles.backdrop} activeOpacity={1} onPress={onClose} />
      <View style={[dpStyles.sheet, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <View style={dpStyles.handle} />
        <Text style={[dpStyles.title, { color: colors.foreground }]}>{title}</Text>
        <Row
          label="年"
          val={year}
          onInc={() => setYear((v) => Math.min(v + 1, today.getFullYear() + 2))}
          onDec={() => setYear((v) => Math.max(v - 1, 2020))}
          min={2020}
          max={today.getFullYear() + 2}
          unit="年"
        />
        <Row
          label="月"
          val={month}
          onInc={() => setMonth((v) => Math.min(v + 1, 12))}
          onDec={() => setMonth((v) => Math.max(v - 1, 1))}
          min={1}
          max={12}
          unit="月"
        />
        <Row
          label="日"
          val={clampedDay}
          onInc={() => setDay((v) => Math.min(v + 1, daysInMonth))}
          onDec={() => setDay((v) => Math.max(v - 1, 1))}
          min={1}
          max={daysInMonth}
          unit="日"
        />
        <View style={dpStyles.actions}>
          <TouchableOpacity
            onPress={onClose}
            style={[dpStyles.cancelBtn, { borderColor: colors.border, backgroundColor: colors.secondary }]}
          >
            <Text style={[dpStyles.cancelText, { color: colors.foreground }]}>キャンセル</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={handleConfirm}
            style={[dpStyles.confirmBtn, { backgroundColor: colors.primary }]}
          >
            <Text style={dpStyles.confirmText}>確定</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const dpStyles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.6)" },
  sheet: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    borderTopWidth: 1,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    padding: 24,
    paddingBottom: 40,
  },
  handle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: "#555",
    alignSelf: "center",
    marginBottom: 16,
  },
  title: {
    fontSize: 17,
    fontFamily: "Inter_700Bold",
    textAlign: "center",
    marginBottom: 20,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
  },
  rowLabel: {
    fontSize: 14,
    fontFamily: "Inter_500Medium",
    width: 32,
  },
  stepper: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
  },
  stepBtn: {
    width: 40,
    height: 40,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  stepVal: {
    fontSize: 22,
    fontFamily: "Inter_700Bold",
    minWidth: 80,
    textAlign: "center",
  },
  actions: {
    flexDirection: "row",
    gap: 12,
    marginTop: 16,
  },
  cancelBtn: {
    flex: 1,
    borderRadius: 12,
    borderWidth: 1,
    paddingVertical: 13,
    alignItems: "center",
  },
  cancelText: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  confirmBtn: {
    flex: 1,
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: "center",
  },
  confirmText: { color: "#fff", fontSize: 14, fontFamily: "Inter_600SemiBold" },
});

function StatsSparkline({
  stats,
  colors,
}: {
  stats: StatRecord[];
  colors: ReturnType<typeof import("@/hooks/useColors").useColors>;
}) {
  const last = stats.slice(-8);
  if (last.length === 0) return null;

  const maxPlays = Math.max(...last.map((s) => s.plays), 1);

  return (
    <View style={sparkStyles.wrap}>
      {last.map((s, i) => {
        const h = Math.max(4, (s.plays / maxPlays) * 48);
        return (
          <View key={i} style={sparkStyles.col}>
            <View style={sparkStyles.barWrap}>
              <View
                style={[
                  sparkStyles.bar,
                  { height: h, backgroundColor: colors.primary },
                ]}
              />
            </View>
            <Text style={[sparkStyles.label, { color: colors.mutedForeground }]}>
              {formatDateShort(s.date)}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

const sparkStyles = StyleSheet.create({
  wrap: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 4,
    height: 68,
    paddingTop: 12,
  },
  col: {
    flex: 1,
    alignItems: "center",
    gap: 2,
  },
  barWrap: {
    flex: 1,
    justifyContent: "flex-end",
  },
  bar: {
    borderRadius: 3,
    width: "80%",
  },
  label: {
    fontSize: 8,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
  },
});

export default function ProjectDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const {
    getProjectById,
    updateProject,
    deleteProject,
    removeImageFromProject,
    addStatRecord,
  } = useProjects();
  const { getAssetById } = useLibrary();

  const project = getProjectById(id ?? "");
  const [editMode, setEditMode] = useState(false);
  const [editName, setEditName] = useState(project?.name ?? "");
  const [editDesc, setEditDesc] = useState(project?.description ?? "");
  const [editSunoTitle, setEditSunoTitle] = useState(project?.sunoSongTitle ?? "");
  const [editSunoUrl, setEditSunoUrl] = useState(project?.sunoUrl ?? "");
  const [editLyrics, setEditLyrics] = useState(project?.lyrics ?? "");
  const [editHookVideoUri, setEditHookVideoUri] = useState(project?.hookVideoUri ?? "");
  const [editFinishedSongUri, setEditFinishedSongUri] = useState(project?.finishedSongUri ?? "");

  const [prodDatePickerVisible, setProdDatePickerVisible] = useState(false);
  const [pubDatePickerVisible, setPubDatePickerVisible] = useState(false);

  const [lyricsExpanded, setLyricsExpanded] = useState(false);
  const [statsExpanded, setStatsExpanded] = useState(false);

  const [newPlays, setNewPlays] = useState("");
  const [newLikes, setNewLikes] = useState("");
  const [newComments, setNewComments] = useState("");

  if (!project) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <TouchableOpacity
          onPress={() => router.back()}
          style={[styles.backBtn, { top: insets.top + 12 }]}
        >
          <Ionicons name="chevron-back" size={22} color={colors.foreground} />
        </TouchableOpacity>
        <Text style={[styles.notFound, { color: colors.mutedForeground }]}>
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

  const latestStat = project.stats.length > 0 ? project.stats[project.stats.length - 1] : null;

  const handleSave = () => {
    updateProject(project.id, {
      name: editName.trim() || project.name,
      description: editDesc.trim(),
      sunoSongTitle: editSunoTitle.trim(),
      sunoUrl: editSunoUrl.trim(),
      lyrics: editLyrics,
      hookVideoUri: editHookVideoUri.trim() || undefined,
      finishedSongUri: editFinishedSongUri.trim() || undefined,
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

  const handleStatusChange = (status: ProjectStatus) => {
    updateProject(project.id, { status });
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  const handleRemoveImage = (imageId: string) => {
    Alert.alert("画像を外す", "この画像をプロジェクトから外しますか？", [
      { text: "キャンセル", style: "cancel" },
      { text: "外す", onPress: () => removeImageFromProject(project.id, imageId) },
    ]);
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

  const handlePickHookVideo = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["videos"],
      allowsEditing: false,
      quality: 1,
    });
    if (!result.canceled && result.assets[0]) {
      const uri = result.assets[0].uri;
      updateProject(project.id, { hookVideoUri: uri });
      setEditHookVideoUri(uri);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
  };

  const handleAddStat = () => {
    const plays = parseInt(newPlays) || 0;
    const likes = parseInt(newLikes) || 0;
    const comments = parseInt(newComments) || 0;
    addStatRecord(project.id, { plays, likes, comments });
    setNewPlays("");
    setNewLikes("");
    setNewComments("");
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  };

  const currentStatus = project.status ?? "drafting";
  const statusInfo = STATUS_OPTIONS.find((s) => s.key === currentStatus)!;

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
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="chevron-back" size={22} color={colors.foreground} />
        </TouchableOpacity>
        <View style={styles.topActions}>
          {editMode ? (
            <>
              <TouchableOpacity
                onPress={() => setEditMode(false)}
                style={[styles.topBtn, { borderColor: colors.border }]}
              >
                <Text style={[styles.topBtnText, { color: colors.foreground }]}>キャンセル</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={handleSave}
                style={[styles.topBtn, { backgroundColor: colors.primary, borderColor: colors.primary }]}
              >
                <Text style={[styles.topBtnText, { color: "#fff" }]}>保存</Text>
              </TouchableOpacity>
            </>
          ) : (
            <>
              <TouchableOpacity onPress={() => setEditMode(true)} style={styles.iconBtn}>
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
        {coverAsset ? (
          <Image source={{ uri: coverAsset.uri }} style={styles.coverImage} contentFit="cover" />
        ) : (
          <View style={[styles.coverPlaceholder, { backgroundColor: colors.card }]}>
            <MaterialCommunityIcons name="music-circle" size={64} color={colors.primary} />
          </View>
        )}

        <View style={[styles.statusStrip, { backgroundColor: colors.card, borderColor: colors.border }]}>
          {STATUS_OPTIONS.map((opt) => {
            const isActive = currentStatus === opt.key;
            return (
              <TouchableOpacity
                key={opt.key}
                onPress={() => handleStatusChange(opt.key)}
                style={[
                  styles.statusBtn,
                  {
                    backgroundColor: isActive ? opt.color + "22" : "transparent",
                    borderColor: isActive ? opt.color : "transparent",
                  },
                ]}
              >
                <Ionicons
                  name={opt.icon as any}
                  size={13}
                  color={isActive ? opt.color : colors.mutedForeground}
                />
                <Text
                  style={[
                    styles.statusBtnText,
                    { color: isActive ? opt.color : colors.mutedForeground },
                  ]}
                >
                  {opt.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <View style={styles.info}>
          {editMode ? (
            <View style={styles.editForm}>
              <TextInput
                value={editName}
                onChangeText={setEditName}
                style={[styles.editInput, styles.editNameInput, { color: colors.foreground, borderColor: colors.border, backgroundColor: colors.card }]}
                placeholder="プロジェクト名"
                placeholderTextColor={colors.mutedForeground}
              />
              <TextInput
                value={editSunoTitle}
                onChangeText={setEditSunoTitle}
                style={[styles.editInput, { color: colors.foreground, borderColor: colors.border, backgroundColor: colors.card }]}
                placeholder="Suno曲タイトル"
                placeholderTextColor={colors.mutedForeground}
              />
              <TextInput
                value={editSunoUrl}
                onChangeText={setEditSunoUrl}
                style={[styles.editInput, { color: colors.foreground, borderColor: colors.border, backgroundColor: colors.card }]}
                placeholder="SunoのURL (任意)"
                placeholderTextColor={colors.mutedForeground}
                keyboardType="url"
                autoCapitalize="none"
              />
              <TextInput
                value={editDesc}
                onChangeText={setEditDesc}
                style={[styles.editInput, styles.editTextarea, { color: colors.foreground, borderColor: colors.border, backgroundColor: colors.card }]}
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
                  <MaterialCommunityIcons name="music-note" size={14} color={colors.accent} />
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
                <MaterialCommunityIcons name="music-circle" size={16} color="#fff" />
                <Text style={styles.sunoBtnText}>
                  {project.sunoUrl ? "Sunoで開く" : "Suno.comを開く"}
                </Text>
              </TouchableOpacity>
            </>
          )}
        </View>

        <View style={[styles.section, { borderTopColor: colors.border }]}>
          <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>日程</Text>
          <View style={styles.datesRow}>
            <TouchableOpacity
              onPress={() => setProdDatePickerVisible(true)}
              style={[styles.dateCard, { backgroundColor: colors.card, borderColor: colors.border }]}
            >
              <Ionicons name="hammer-outline" size={14} color={colors.primary} />
              <View>
                <Text style={[styles.dateName, { color: colors.mutedForeground }]}>制作日</Text>
                <Text style={[styles.dateVal, { color: project.productionDate ? colors.foreground : colors.mutedForeground }]}>
                  {project.productionDate ? formatDate(project.productionDate) : "未設定"}
                </Text>
              </View>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => setPubDatePickerVisible(true)}
              style={[styles.dateCard, { backgroundColor: colors.card, borderColor: colors.border }]}
            >
              <Ionicons name="megaphone-outline" size={14} color={colors.success} />
              <View>
                <Text style={[styles.dateName, { color: colors.mutedForeground }]}>公開日</Text>
                <Text style={[styles.dateVal, { color: project.publishDate ? colors.foreground : colors.mutedForeground }]}>
                  {project.publishDate ? formatDate(project.publishDate) : "未設定"}
                </Text>
              </View>
            </TouchableOpacity>
          </View>
        </View>

        <View style={[styles.section, { borderTopColor: colors.border }]}>
          <TouchableOpacity
            onPress={() => setLyricsExpanded((v) => !v)}
            style={styles.sectionHeader}
          >
            <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>歌詞</Text>
            <View style={styles.sectionHeaderRight}>
              {project.lyrics ? (
                <Text style={[styles.sectionBadge, { color: colors.primary }]}>入力済</Text>
              ) : (
                <Text style={[styles.sectionBadge, { color: colors.mutedForeground }]}>未入力</Text>
              )}
              <Ionicons
                name={lyricsExpanded ? "chevron-up" : "chevron-down"}
                size={16}
                color={colors.mutedForeground}
              />
            </View>
          </TouchableOpacity>
          {lyricsExpanded && (
            <TextInput
              value={editMode ? editLyrics : project.lyrics}
              onChangeText={editMode ? setEditLyrics : (v) => {
                updateProject(project.id, { lyrics: v });
              }}
              placeholder="歌詞を入力..."
              placeholderTextColor={colors.mutedForeground}
              multiline
              style={[
                styles.lyricsInput,
                {
                  color: colors.foreground,
                  backgroundColor: colors.card,
                  borderColor: colors.border,
                },
              ]}
              textAlignVertical="top"
            />
          )}
        </View>

        <View style={[styles.section, { borderTopColor: colors.border }]}>
          <TouchableOpacity
            onPress={() => setStatsExpanded((v) => !v)}
            style={styles.sectionHeader}
          >
            <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>再生数・反応</Text>
            <View style={styles.sectionHeaderRight}>
              {latestStat && (
                <Text style={[styles.sectionBadge, { color: colors.success }]}>
                  ▶ {latestStat.plays.toLocaleString()}
                </Text>
              )}
              <Ionicons
                name={statsExpanded ? "chevron-up" : "chevron-down"}
                size={16}
                color={colors.mutedForeground}
              />
            </View>
          </TouchableOpacity>
          {statsExpanded && (
            <View style={styles.statsContent}>
              {latestStat && (
                <View style={[styles.statsLatest, { backgroundColor: colors.card, borderColor: colors.border }]}>
                  <View style={styles.statItem}>
                    <Ionicons name="play" size={14} color={colors.success} />
                    <Text style={[styles.statNum, { color: colors.foreground }]}>
                      {latestStat.plays.toLocaleString()}
                    </Text>
                    <Text style={[styles.statName, { color: colors.mutedForeground }]}>再生</Text>
                  </View>
                  <View style={[styles.statDivider, { backgroundColor: colors.border }]} />
                  <View style={styles.statItem}>
                    <Ionicons name="heart" size={14} color="#ef4444" />
                    <Text style={[styles.statNum, { color: colors.foreground }]}>
                      {latestStat.likes.toLocaleString()}
                    </Text>
                    <Text style={[styles.statName, { color: colors.mutedForeground }]}>いいね</Text>
                  </View>
                  <View style={[styles.statDivider, { backgroundColor: colors.border }]} />
                  <View style={styles.statItem}>
                    <Ionicons name="chatbubble" size={14} color={colors.accent} />
                    <Text style={[styles.statNum, { color: colors.foreground }]}>
                      {latestStat.comments.toLocaleString()}
                    </Text>
                    <Text style={[styles.statName, { color: colors.mutedForeground }]}>コメント</Text>
                  </View>
                </View>
              )}

              {project.stats.length > 1 && (
                <View style={[styles.chartBox, { backgroundColor: colors.card, borderColor: colors.border }]}>
                  <Text style={[styles.chartTitle, { color: colors.mutedForeground }]}>
                    再生数の推移
                  </Text>
                  <StatsSparkline stats={project.stats} colors={colors} />
                </View>
              )}

              <View style={[styles.statEntry, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <Text style={[styles.statEntryTitle, { color: colors.foreground }]}>
                  数値を記録
                </Text>
                <View style={styles.statInputRow}>
                  <View style={styles.statInputItem}>
                    <Text style={[styles.statInputLabel, { color: colors.mutedForeground }]}>
                      <Ionicons name="play" size={11} /> 再生数
                    </Text>
                    <TextInput
                      value={newPlays}
                      onChangeText={setNewPlays}
                      keyboardType="numeric"
                      placeholder="0"
                      placeholderTextColor={colors.mutedForeground}
                      style={[styles.statNumInput, { color: colors.foreground, backgroundColor: colors.secondary, borderColor: colors.border }]}
                    />
                  </View>
                  <View style={styles.statInputItem}>
                    <Text style={[styles.statInputLabel, { color: colors.mutedForeground }]}>
                      <Ionicons name="heart" size={11} /> いいね
                    </Text>
                    <TextInput
                      value={newLikes}
                      onChangeText={setNewLikes}
                      keyboardType="numeric"
                      placeholder="0"
                      placeholderTextColor={colors.mutedForeground}
                      style={[styles.statNumInput, { color: colors.foreground, backgroundColor: colors.secondary, borderColor: colors.border }]}
                    />
                  </View>
                  <View style={styles.statInputItem}>
                    <Text style={[styles.statInputLabel, { color: colors.mutedForeground }]}>
                      <Ionicons name="chatbubble" size={11} /> コメント
                    </Text>
                    <TextInput
                      value={newComments}
                      onChangeText={setNewComments}
                      keyboardType="numeric"
                      placeholder="0"
                      placeholderTextColor={colors.mutedForeground}
                      style={[styles.statNumInput, { color: colors.foreground, backgroundColor: colors.secondary, borderColor: colors.border }]}
                    />
                  </View>
                </View>
                <TouchableOpacity
                  onPress={handleAddStat}
                  style={[styles.statSaveBtn, { backgroundColor: colors.primary }]}
                >
                  <Ionicons name="add-circle-outline" size={16} color="#fff" />
                  <Text style={styles.statSaveBtnText}>記録する</Text>
                </TouchableOpacity>
              </View>

              {project.stats.length > 0 && (
                <View style={styles.historyList}>
                  <Text style={[styles.sectionLabel, { color: colors.mutedForeground, marginBottom: 6 }]}>
                    記録履歴
                  </Text>
                  {project.stats.slice().reverse().slice(0, 5).map((s, i) => (
                    <View
                      key={i}
                      style={[styles.historyRow, { backgroundColor: colors.card, borderColor: colors.border }]}
                    >
                      <Text style={[styles.historyDate, { color: colors.mutedForeground }]}>
                        {formatDate(s.date)}
                      </Text>
                      <Text style={[styles.historyVal, { color: colors.success }]}>
                        ▶ {s.plays.toLocaleString()}
                      </Text>
                      <Text style={[styles.historyVal, { color: "#ef4444" }]}>
                        ♥ {s.likes.toLocaleString()}
                      </Text>
                      <Text style={[styles.historyVal, { color: colors.accent }]}>
                        💬 {s.comments}
                      </Text>
                    </View>
                  ))}
                </View>
              )}
            </View>
          )}
        </View>

        <View style={[styles.section, { borderTopColor: colors.border }]}>
          <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>素材</Text>

          <TouchableOpacity
            onPress={handlePickHookVideo}
            style={[styles.mediaRow, { backgroundColor: colors.card, borderColor: colors.border }]}
          >
            <View style={[styles.mediaIcon, { backgroundColor: colors.accent + "22" }]}>
              <Ionicons name="videocam" size={18} color={colors.accent} />
            </View>
            <View style={styles.mediaInfo}>
              <Text style={[styles.mediaLabel, { color: colors.foreground }]}>Hook動画</Text>
              <Text style={[styles.mediaSub, { color: colors.mutedForeground }]} numberOfLines={1}>
                {project.hookVideoUri ? "設定済み ✓" : "タップして選択"}
              </Text>
            </View>
            {project.hookVideoUri ? (
              <TouchableOpacity
                onPress={() => updateProject(project.id, { hookVideoUri: undefined })}
                style={styles.mediaRemoveBtn}
              >
                <Ionicons name="close-circle" size={20} color={colors.mutedForeground} />
              </TouchableOpacity>
            ) : (
              <Ionicons name="chevron-forward" size={16} color={colors.mutedForeground} />
            )}
          </TouchableOpacity>

          <View style={[styles.mediaRow, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={[styles.mediaIcon, { backgroundColor: colors.primary + "22" }]}>
              <Ionicons name="musical-notes" size={18} color={colors.primary} />
            </View>
            <View style={styles.mediaInfo}>
              <Text style={[styles.mediaLabel, { color: colors.foreground }]}>完成曲のURL/メモ</Text>
              <TextInput
                value={editFinishedSongUri}
                onChangeText={(v) => {
                  setEditFinishedSongUri(v);
                  updateProject(project.id, { finishedSongUri: v.trim() || undefined });
                }}
                placeholder="SunoのURLや曲名を入力"
                placeholderTextColor={colors.mutedForeground}
                style={[styles.mediaInput, { color: colors.foreground }]}
                autoCapitalize="none"
              />
            </View>
          </View>
        </View>

        <View style={[styles.section, { borderTopColor: colors.border }]}>
          <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>
            ジャケット画像 ({projectImages.length}枚)
          </Text>
          {projectImages.length === 0 ? (
            <View style={styles.emptyImages}>
              <Ionicons name="images-outline" size={40} color={colors.mutedForeground} />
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
                      { text: "カバーに設定", onPress: () => handleSetCover(asset.id) },
                      { text: "プロジェクトから外す", style: "destructive", onPress: () => handleRemoveImage(asset.id) },
                      { text: "キャンセル", style: "cancel" },
                    ]);
                  }}
                  style={[
                    styles.gridCell,
                    project.coverImageId === asset.id && { borderColor: colors.primary, borderWidth: 2 },
                  ]}
                >
                  <Image source={{ uri: asset.uri }} style={styles.gridImage} contentFit="cover" />
                  {project.coverImageId === asset.id && (
                    <View style={[styles.coverBadge, { backgroundColor: colors.primary }]}>
                      <Text style={styles.coverBadgeText}>カバー</Text>
                    </View>
                  )}
                </TouchableOpacity>
              ))}
            </View>
          )}
        </View>

        <View style={{ height: Platform.OS === "web" ? 34 : insets.bottom + 24 }} />
      </ScrollView>

      <SimpleDatePicker
        visible={prodDatePickerVisible}
        value={project.productionDate}
        title="制作日を設定"
        colors={colors}
        onConfirm={(ts) => updateProject(project.id, { productionDate: ts })}
        onClose={() => setProdDatePickerVisible(false)}
      />
      <SimpleDatePicker
        visible={pubDatePickerVisible}
        value={project.publishDate}
        title="公開日を設定"
        colors={colors}
        onConfirm={(ts) => updateProject(project.id, { publishDate: ts })}
        onClose={() => setPubDatePickerVisible(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  notFound: { textAlign: "center", marginTop: 200, fontSize: 16 },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  backBtn: { padding: 4 },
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
  topBtnText: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  iconBtn: { padding: 8 },
  coverImage: { width: "100%", height: 220 },
  coverPlaceholder: {
    width: "100%",
    height: 160,
    alignItems: "center",
    justifyContent: "center",
  },
  statusStrip: {
    flexDirection: "row",
    marginHorizontal: 16,
    marginTop: 12,
    borderRadius: 12,
    borderWidth: 1,
    overflow: "hidden",
  },
  statusBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    paddingVertical: 10,
    borderWidth: 1,
    borderRadius: 10,
    margin: 3,
  },
  statusBtnText: { fontSize: 12, fontFamily: "Inter_600SemiBold" },
  info: { padding: 16, gap: 8 },
  projectName: { fontSize: 22, fontFamily: "Inter_700Bold" },
  sunoRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  sunoTitle: { fontSize: 14, fontFamily: "Inter_500Medium" },
  desc: { fontSize: 14, fontFamily: "Inter_400Regular", lineHeight: 20 },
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
  sunoBtnText: { color: "#fff", fontSize: 14, fontFamily: "Inter_600SemiBold" },
  editForm: { gap: 10 },
  editInput: {
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 11,
    fontSize: 15,
    fontFamily: "Inter_400Regular",
  },
  editNameInput: { fontSize: 18, fontFamily: "Inter_700Bold" },
  editTextarea: { minHeight: 80 },
  section: {
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderTopWidth: StyleSheet.hairlineWidth,
    gap: 10,
  },
  sectionLabel: {
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
    textTransform: "uppercase",
    letterSpacing: 0.8,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  sectionHeaderRight: { flexDirection: "row", alignItems: "center", gap: 8 },
  sectionBadge: { fontSize: 12, fontFamily: "Inter_600SemiBold" },
  datesRow: { flexDirection: "row", gap: 12 },
  dateCard: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderRadius: 12,
    borderWidth: 1,
    padding: 12,
  },
  dateName: { fontSize: 10, fontFamily: "Inter_500Medium" },
  dateVal: { fontSize: 13, fontFamily: "Inter_600SemiBold", marginTop: 2 },
  lyricsInput: {
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 12,
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    minHeight: 160,
    lineHeight: 22,
  },
  statsContent: { gap: 10 },
  statsLatest: {
    flexDirection: "row",
    borderRadius: 12,
    borderWidth: 1,
    padding: 14,
    alignItems: "center",
  },
  statItem: { flex: 1, alignItems: "center", gap: 2 },
  statDivider: { width: 1, height: 32, marginHorizontal: 4 },
  statNum: { fontSize: 18, fontFamily: "Inter_700Bold" },
  statName: { fontSize: 10, fontFamily: "Inter_400Regular" },
  chartBox: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 14,
  },
  chartTitle: { fontSize: 11, fontFamily: "Inter_500Medium" },
  statEntry: { borderRadius: 12, borderWidth: 1, padding: 14, gap: 12 },
  statEntryTitle: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  statInputRow: { flexDirection: "row", gap: 8 },
  statInputItem: { flex: 1, gap: 4 },
  statInputLabel: { fontSize: 10, fontFamily: "Inter_500Medium" },
  statNumInput: {
    borderRadius: 8,
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 8,
    fontSize: 14,
    fontFamily: "Inter_600SemiBold",
    textAlign: "center",
  },
  statSaveBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderRadius: 10,
    paddingVertical: 11,
  },
  statSaveBtnText: { color: "#fff", fontSize: 14, fontFamily: "Inter_600SemiBold" },
  historyList: { gap: 4 },
  historyRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderRadius: 8,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  historyDate: { flex: 1, fontSize: 11, fontFamily: "Inter_400Regular" },
  historyVal: { fontSize: 11, fontFamily: "Inter_600SemiBold" },
  mediaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderRadius: 12,
    borderWidth: 1,
    padding: 12,
  },
  mediaIcon: {
    width: 40,
    height: 40,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  mediaInfo: { flex: 1 },
  mediaLabel: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  mediaSub: { fontSize: 11, fontFamily: "Inter_400Regular", marginTop: 2 },
  mediaInput: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    marginTop: 4,
    paddingVertical: 0,
  },
  mediaRemoveBtn: { padding: 4 },
  emptyImages: { alignItems: "center", justifyContent: "center", padding: 32, gap: 12 },
  emptyText: { fontSize: 13, fontFamily: "Inter_400Regular", textAlign: "center" },
  imageGrid: { flexDirection: "row", flexWrap: "wrap", gap: GAP },
  gridCell: { width: CELL, height: CELL, borderRadius: 4, overflow: "hidden" },
  gridImage: { width: "100%", height: "100%" },
  coverBadge: {
    position: "absolute",
    bottom: 4,
    left: 4,
    borderRadius: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  coverBadgeText: { color: "#fff", fontSize: 9, fontFamily: "Inter_600SemiBold" },
});
