import { Image } from "expo-image";
import { router } from "expo-router";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import React from "react";
import {
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  Dimensions,
} from "react-native";

import { Project, ProjectStatus } from "@/contexts/ProjectContext";
import { useLibrary } from "@/contexts/LibraryContext";
import { useColors } from "@/hooks/useColors";

const { width: SCREEN_W } = Dimensions.get("window");
const CARD_W = (SCREEN_W - 48) / 2;

const STATUS_LABELS: Record<ProjectStatus, string> = {
  drafting: "制作中",
  published: "公開済",
  completed: "完了",
};

const STATUS_COLORS: Record<ProjectStatus, string> = {
  drafting: "#f59e0b",
  published: "#22c55e",
  completed: "#6b7280",
};

interface ProjectCardProps {
  project: Project;
  onLongPress?: () => void;
}

export function ProjectCard({ project, onLongPress }: ProjectCardProps) {
  const colors = useColors();
  const { getAssetById } = useLibrary();

  const coverAsset = project.coverImageId
    ? getAssetById(project.coverImageId)
    : undefined;

  const handlePress = () => {
    router.push(`/project/${project.id}`);
  };

  const statusColor = STATUS_COLORS[project.status ?? "drafting"];
  const statusLabel = STATUS_LABELS[project.status ?? "drafting"];

  return (
    <TouchableOpacity
      onPress={handlePress}
      onLongPress={onLongPress}
      activeOpacity={0.85}
      style={[
        styles.card,
        { backgroundColor: colors.card, borderColor: colors.border, width: CARD_W },
      ]}
    >
      <View style={[styles.cover, { backgroundColor: colors.secondary }]}>
        {coverAsset ? (
          <Image
            source={{ uri: coverAsset.uri }}
            style={styles.coverImage}
            contentFit="cover"
          />
        ) : (
          <View style={styles.coverPlaceholder}>
            <MaterialCommunityIcons
              name="music-note"
              size={32}
              color={colors.primary}
            />
          </View>
        )}
        <View style={[styles.statusBadge, { backgroundColor: statusColor + "dd" }]}>
          <Text style={styles.statusText}>{statusLabel}</Text>
        </View>
        <View style={[styles.countBadge, { backgroundColor: "rgba(0,0,0,0.65)" }]}>
          <Ionicons name="images" size={10} color="#fff" />
          <Text style={styles.countText}>{project.imageIds.length}</Text>
        </View>
      </View>
      <View style={styles.info}>
        <Text
          style={[styles.name, { color: colors.foreground }]}
          numberOfLines={1}
        >
          {project.name}
        </Text>
        <View style={styles.metaRow}>
          {project.sunoSongTitle ? (
            <Text
              style={[styles.sub, { color: colors.accent }]}
              numberOfLines={1}
            >
              {project.sunoSongTitle}
            </Text>
          ) : project.description ? (
            <Text
              style={[styles.sub, { color: colors.mutedForeground }]}
              numberOfLines={1}
            >
              {project.description}
            </Text>
          ) : (
            <Text style={[styles.sub, { color: colors.mutedForeground }]}>
              メモなし
            </Text>
          )}
        </View>
        <View style={styles.indicators}>
          {project.lyrics ? (
            <View style={[styles.dot, { backgroundColor: colors.primary + "88" }]}>
              <Text style={styles.dotText}>歌詞</Text>
            </View>
          ) : null}
          {project.hookVideoUri ? (
            <View style={[styles.dot, { backgroundColor: colors.accent + "88" }]}>
              <Text style={styles.dotText}>Hook</Text>
            </View>
          ) : null}
          {project.stats.length > 0 ? (
            <View style={[styles.dot, { backgroundColor: colors.success + "88" }]}>
              <Text style={styles.dotText}>統計</Text>
            </View>
          ) : null}
        </View>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 12,
    borderWidth: 1,
    overflow: "hidden",
  },
  cover: {
    width: "100%",
    aspectRatio: 1,
    position: "relative",
  },
  coverImage: {
    width: "100%",
    height: "100%",
  },
  coverPlaceholder: {
    width: "100%",
    height: "100%",
    alignItems: "center",
    justifyContent: "center",
  },
  statusBadge: {
    position: "absolute",
    top: 6,
    left: 6,
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  statusText: {
    color: "#fff",
    fontSize: 9,
    fontFamily: "Inter_700Bold",
  },
  countBadge: {
    position: "absolute",
    bottom: 6,
    right: 6,
    borderRadius: 8,
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    paddingHorizontal: 6,
    paddingVertical: 3,
  },
  countText: {
    color: "#fff",
    fontSize: 10,
    fontFamily: "Inter_600SemiBold",
  },
  info: {
    padding: 10,
    gap: 3,
  },
  name: {
    fontSize: 13,
    fontFamily: "Inter_600SemiBold",
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  sub: {
    fontSize: 11,
    fontFamily: "Inter_400Regular",
    flex: 1,
  },
  indicators: {
    flexDirection: "row",
    gap: 4,
    flexWrap: "wrap",
    marginTop: 2,
  },
  dot: {
    borderRadius: 4,
    paddingHorizontal: 4,
    paddingVertical: 1,
  },
  dotText: {
    color: "#fff",
    fontSize: 8,
    fontFamily: "Inter_600SemiBold",
  },
});
