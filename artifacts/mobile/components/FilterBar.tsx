import { Ionicons } from "@expo/vector-icons";
import React from "react";
import {
  ScrollView,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  View,
  Text,
} from "react-native";

import { useColors } from "@/hooks/useColors";

interface Chip {
  label: string;
  value: string | null;
  icon?: React.ReactNode;
}

interface FilterBarProps {
  searchQuery: string;
  onSearchChange: (q: string) => void;
  tags: string[];
  activeTag: string | null;
  onTagPress: (tag: string | null) => void;
  favoritesActive: boolean;
  onFavoritesPress: () => void;
}

export function FilterBar({
  searchQuery,
  onSearchChange,
  tags,
  activeTag,
  onTagPress,
  favoritesActive,
  onFavoritesPress,
}: FilterBarProps) {
  const colors = useColors();

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View
        style={[
          styles.searchRow,
          { backgroundColor: colors.secondary, borderColor: colors.border },
        ]}
      >
        <Ionicons
          name="search"
          size={16}
          color={colors.mutedForeground}
          style={styles.searchIcon}
        />
        <TextInput
          value={searchQuery}
          onChangeText={onSearchChange}
          placeholder="ファイル名・タグを検索"
          placeholderTextColor={colors.mutedForeground}
          style={[styles.searchInput, { color: colors.foreground }]}
          returnKeyType="search"
        />
        {searchQuery.length > 0 && (
          <TouchableOpacity onPress={() => onSearchChange("")}>
            <Ionicons name="close-circle" size={16} color={colors.mutedForeground} />
          </TouchableOpacity>
        )}
      </View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chips}
      >
        <TouchableOpacity
          onPress={onFavoritesPress}
          style={[
            styles.chip,
            {
              backgroundColor: favoritesActive ? "#ef4444" : colors.secondary,
              borderColor: favoritesActive ? "#ef4444" : colors.border,
            },
          ]}
        >
          <Ionicons
            name={favoritesActive ? "heart" : "heart-outline"}
            size={13}
            color={favoritesActive ? "#fff" : colors.mutedForeground}
          />
          <Text
            style={[
              styles.chipText,
              { color: favoritesActive ? "#fff" : colors.mutedForeground },
            ]}
          >
            お気に入り
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => onTagPress(null)}
          style={[
            styles.chip,
            {
              backgroundColor: activeTag === null && !favoritesActive ? colors.primary : colors.secondary,
              borderColor: activeTag === null && !favoritesActive ? colors.primary : colors.border,
            },
          ]}
        >
          <Text
            style={[
              styles.chipText,
              {
                color:
                  activeTag === null && !favoritesActive
                    ? "#fff"
                    : colors.mutedForeground,
              },
            ]}
          >
            すべて
          </Text>
        </TouchableOpacity>
        {tags.map((tag) => (
          <TouchableOpacity
            key={tag}
            onPress={() => onTagPress(tag === activeTag ? null : tag)}
            style={[
              styles.chip,
              {
                backgroundColor:
                  activeTag === tag ? colors.primary : colors.secondary,
                borderColor:
                  activeTag === tag ? colors.primary : colors.border,
              },
            ]}
          >
            <Ionicons
              name="pricetag"
              size={11}
              color={activeTag === tag ? "#fff" : colors.accent}
            />
            <Text
              style={[
                styles.chipText,
                { color: activeTag === tag ? "#fff" : colors.mutedForeground },
              ]}
            >
              {tag}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingBottom: 8,
  },
  searchRow: {
    flexDirection: "row",
    alignItems: "center",
    marginHorizontal: 12,
    marginVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  searchIcon: {
    marginRight: 6,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    fontFamily: "Inter_400Regular",
  },
  chips: {
    paddingHorizontal: 12,
    gap: 6,
    flexDirection: "row",
  },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
  },
  chipText: {
    fontSize: 12,
    fontFamily: "Inter_500Medium",
  },
});
