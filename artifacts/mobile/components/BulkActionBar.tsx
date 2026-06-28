import * as Haptics from "expo-haptics";
import { Ionicons } from "@expo/vector-icons";
import React from "react";
import {
  Alert,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  Platform,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useColors } from "@/hooks/useColors";
import { useLibrary } from "@/contexts/LibraryContext";

interface BulkActionBarProps {
  selectedCount: number;
  onClear: () => void;
  onSelectAll: () => void;
  onAddTag: () => void;
  onAddToProject: () => void;
  onDelete: () => void;
  onFavorite: () => void;
}

export function BulkActionBar({
  selectedCount,
  onClear,
  onSelectAll,
  onAddTag,
  onAddToProject,
  onDelete,
  onFavorite,
}: BulkActionBarProps) {
  const colors = useColors();
  const insets = useSafeAreaInsets();

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: colors.card,
          borderTopColor: colors.border,
          paddingBottom: Platform.OS === "web" ? 34 : insets.bottom + 8,
        },
      ]}
    >
      <View style={styles.topRow}>
        <TouchableOpacity onPress={onClear} style={styles.iconBtn}>
          <Ionicons name="close" size={20} color={colors.foreground} />
        </TouchableOpacity>
        <Text style={[styles.countText, { color: colors.foreground }]}>
          {selectedCount}件選択中
        </Text>
        <TouchableOpacity onPress={onSelectAll} style={styles.textBtn}>
          <Text style={[styles.textBtnLabel, { color: colors.accent }]}>
            すべて選択
          </Text>
        </TouchableOpacity>
      </View>
      <View style={styles.actions}>
        <ActionButton
          icon="heart"
          label="お気に入り"
          color={colors.mutedForeground}
          onPress={onFavorite}
        />
        <ActionButton
          icon="pricetag"
          label="タグ追加"
          color={colors.accent}
          onPress={onAddTag}
        />
        <ActionButton
          icon="folder"
          label="プロジェクト"
          color={colors.primary}
          onPress={onAddToProject}
        />
        <ActionButton
          icon="trash"
          label="削除"
          color={colors.destructive}
          onPress={onDelete}
        />
      </View>
    </View>
  );
}

function ActionButton({
  icon,
  label,
  color,
  onPress,
}: {
  icon: string;
  label: string;
  color: string;
  onPress: () => void;
}) {
  return (
    <TouchableOpacity
      onPress={() => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        onPress();
      }}
      style={styles.actionBtn}
    >
      <Ionicons name={icon as any} size={22} color={color} />
      <Text style={[styles.actionLabel, { color }]}>{label}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    borderTopWidth: 1,
    paddingTop: 8,
  },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    marginBottom: 8,
  },
  iconBtn: {
    padding: 4,
  },
  countText: {
    flex: 1,
    textAlign: "center",
    fontSize: 14,
    fontFamily: "Inter_600SemiBold",
  },
  textBtn: {
    padding: 4,
  },
  textBtnLabel: {
    fontSize: 13,
    fontFamily: "Inter_500Medium",
  },
  actions: {
    flexDirection: "row",
    justifyContent: "space-around",
    paddingHorizontal: 12,
    paddingVertical: 4,
  },
  actionBtn: {
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
  },
  actionLabel: {
    fontSize: 11,
    fontFamily: "Inter_500Medium",
  },
});
