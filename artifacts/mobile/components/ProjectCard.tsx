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

import { Project } from "@/contexts/ProjectContext";
import { useLibrary } from "@/contexts/LibraryContext";
import { useColors } from "@/hooks/useColors";

const { width: SCREEN_W } = Dimensions.get("window");
const CARD_W = (SCREEN_W - 48) / 2;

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
        <View style={[styles.countBadge, { backgroundColor: "rgba(0,0,0,0.65)" }]}>
          <Ionicons name="images" size={10} color="#fff" />
          <Text style={styles.countText}>{project.imageIds.length}</Text>
        </View>
        {project.sunoUrl ? (
          <View style={[styles.sunoBadge, { backgroundColor: colors.primary }]}>
            <MaterialCommunityIcons name="music-circle" size={10} color="#fff" />
          </View>
        ) : null}
      </View>
      <View style={styles.info}>
        <Text
          style={[styles.name, { color: colors.foreground }]}
          numberOfLines={1}
        >
          {project.name}
        </Text>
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
        ) : null}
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
  sunoBadge: {
    position: "absolute",
    top: 6,
    right: 6,
    borderRadius: 8,
    padding: 4,
  },
  info: {
    padding: 10,
    gap: 2,
  },
  name: {
    fontSize: 13,
    fontFamily: "Inter_600SemiBold",
  },
  sub: {
    fontSize: 11,
    fontFamily: "Inter_400Regular",
  },
});
