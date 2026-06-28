import * as Haptics from "expo-haptics";
import { Image } from "expo-image";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import React, { useCallback } from "react";
import {
  Dimensions,
  FlatList,
  Platform,
  StyleSheet,
  TouchableOpacity,
  View,
  ActivityIndicator,
  Text,
} from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";

import { AssetMeta } from "@/contexts/LibraryContext";
import { useColors } from "@/hooks/useColors";

const { width: SCREEN_W } = Dimensions.get("window");
const COLS = 3;
const GAP = 2;
const CELL = (SCREEN_W - GAP * (COLS + 1)) / COLS;

interface PhotoCardProps {
  asset: AssetMeta;
  selected: boolean;
  selectionMode: boolean;
  onPress: () => void;
  onLongPress: () => void;
}

function PhotoCardItem({
  asset,
  selected,
  selectionMode,
  onPress,
  onLongPress,
}: PhotoCardProps) {
  const colors = useColors();
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handlePress = () => {
    scale.value = withSpring(0.94, {}, () => {
      scale.value = withSpring(1);
    });
    onPress();
  };

  const handleLongPress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    onLongPress();
  };

  return (
    <TouchableOpacity
      onPress={handlePress}
      onLongPress={handleLongPress}
      activeOpacity={0.9}
      style={styles.cell}
      testID={`photo-${asset.id}`}
    >
      <Animated.View style={animatedStyle}>
        <Image
          source={{ uri: asset.uri }}
          style={styles.image}
          contentFit="cover"
          transition={200}
        />
        {asset.isFavorite && !selectionMode && (
          <View style={[styles.favBadge, { backgroundColor: "rgba(0,0,0,0.5)" }]}>
            <Ionicons name="heart" size={10} color="#ef4444" />
          </View>
        )}
        {asset.tags.length > 0 && !selectionMode && (
          <View
            style={[styles.tagDot, { backgroundColor: colors.accent }]}
          />
        )}
        {selectionMode && (
          <View
            style={[
              styles.selectionOverlay,
              selected && { backgroundColor: "rgba(124,58,237,0.5)" },
            ]}
          >
            <View
              style={[
                styles.checkbox,
                {
                  borderColor: selected ? colors.primary : "rgba(255,255,255,0.8)",
                  backgroundColor: selected ? colors.primary : "transparent",
                },
              ]}
            >
              {selected && (
                <Ionicons name="checkmark" size={12} color="#fff" />
              )}
            </View>
          </View>
        )}
      </Animated.View>
    </TouchableOpacity>
  );
}

interface PhotoGridProps {
  assets: AssetMeta[];
  selectedIds: Set<string>;
  selectionMode: boolean;
  onToggleSelect: (id: string) => void;
  onEnterSelection: (id: string) => void;
  loading?: boolean;
  emptyText?: string;
}

export function PhotoGrid({
  assets,
  selectedIds,
  selectionMode,
  onToggleSelect,
  onEnterSelection,
  loading,
  emptyText = "画像がありません",
}: PhotoGridProps) {
  const colors = useColors();

  const handlePress = useCallback(
    (asset: AssetMeta) => {
      if (selectionMode) {
        onToggleSelect(asset.id);
      } else {
        router.push(`/photo/${asset.id}`);
      }
    },
    [selectionMode, onToggleSelect]
  );

  const renderItem = useCallback(
    ({ item }: { item: AssetMeta }) => (
      <PhotoCardItem
        asset={item}
        selected={selectedIds.has(item.id)}
        selectionMode={selectionMode}
        onPress={() => handlePress(item)}
        onLongPress={() => onEnterSelection(item.id)}
      />
    ),
    [selectedIds, selectionMode, handlePress, onEnterSelection]
  );

  if (loading) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>
          読み込み中...
        </Text>
      </View>
    );
  }

  if (assets.length === 0) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <Ionicons name="images-outline" size={48} color={colors.mutedForeground} />
        <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>
          {emptyText}
        </Text>
      </View>
    );
  }

  return (
    <FlatList
      data={assets}
      keyExtractor={(item) => item.id}
      renderItem={renderItem}
      numColumns={COLS}
      scrollEnabled={assets.length > 0}
      showsVerticalScrollIndicator={false}
      contentContainerStyle={[
        styles.grid,
        Platform.OS === "web" && { paddingBottom: 34 },
      ]}
      ItemSeparatorComponent={() => <View style={{ height: GAP }} />}
      columnWrapperStyle={{ gap: GAP, paddingHorizontal: GAP }}
    />
  );
}

const styles = StyleSheet.create({
  grid: {
    paddingVertical: GAP,
  },
  cell: {
    width: CELL,
    height: CELL,
    overflow: "hidden",
    borderRadius: 4,
  },
  image: {
    width: CELL,
    height: CELL,
  },
  favBadge: {
    position: "absolute",
    bottom: 4,
    left: 4,
    borderRadius: 8,
    padding: 2,
  },
  tagDot: {
    position: "absolute",
    top: 4,
    right: 4,
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  selectionOverlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "flex-start",
    justifyContent: "flex-start",
    padding: 4,
  },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
  },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
  },
  emptyText: {
    fontSize: 14,
    marginTop: 4,
  },
});
