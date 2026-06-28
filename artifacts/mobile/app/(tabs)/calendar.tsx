import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import React, { useMemo, useState } from "react";
import {
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  Dimensions,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useProjects, Project, ProjectStatus } from "@/contexts/ProjectContext";
import { useColors } from "@/hooks/useColors";

const { width: SCREEN_W } = Dimensions.get("window");
const CELL_W = Math.floor((SCREEN_W - 32) / 7);

const WEEKDAYS = ["日", "月", "火", "水", "木", "金", "土"];
const MONTHS_JA = [
  "1月", "2月", "3月", "4月", "5月", "6月",
  "7月", "8月", "9月", "10月", "11月", "12月",
];

const STATUS_COLORS: Record<ProjectStatus, string> = {
  drafting: "#f59e0b",
  published: "#22c55e",
  completed: "#6b7280",
};

const STATUS_LABELS: Record<ProjectStatus, string> = {
  drafting: "制作中",
  published: "公開済",
  completed: "完了",
};

function toDateKey(ts: number) {
  const d = new Date(ts);
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
}

function getDaysInMonth(year: number, month: number) {
  return new Date(year, month + 1, 0).getDate();
}

function getFirstWeekday(year: number, month: number) {
  return new Date(year, month, 1).getDay();
}

export default function CalendarScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { projects } = useProjects();

  const today = new Date();
  const [viewYear, setViewYear] = useState(today.getFullYear());
  const [viewMonth, setViewMonth] = useState(today.getMonth());
  const [selectedDay, setSelectedDay] = useState<number | null>(null);
  const [daySheetVisible, setDaySheetVisible] = useState(false);

  const prevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
    setSelectedDay(null);
  };

  const nextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
    setSelectedDay(null);
  };

  const daysInMonth = getDaysInMonth(viewYear, viewMonth);
  const firstWeekday = getFirstWeekday(viewYear, viewMonth);

  const projectsByDay = useMemo(() => {
    const map: Record<string, Project[]> = {};
    projects.forEach((p) => {
      if (p.productionDate) {
        const key = toDateKey(p.productionDate);
        if (!map[key]) map[key] = [];
        map[key].push(p);
      }
      if (p.publishDate && p.publishDate !== p.productionDate) {
        const key = toDateKey(p.publishDate);
        if (!map[key]) map[key] = [];
        if (!map[key].find((x) => x.id === p.id)) map[key].push(p);
      }
    });
    return map;
  }, [projects]);

  const getProjectsForDay = (day: number): Project[] => {
    const key = `${viewYear}-${viewMonth}-${day}`;
    return projectsByDay[key] ?? [];
  };

  const handleDayPress = (day: number) => {
    const projs = getProjectsForDay(day);
    if (projs.length > 0) {
      setSelectedDay(day);
      setDaySheetVisible(true);
    }
  };

  const selectedProjects = selectedDay ? getProjectsForDay(selectedDay) : [];

  const cells: (number | null)[] = [
    ...Array(firstWeekday).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];

  while (cells.length % 7 !== 0) cells.push(null);

  const isToday = (day: number) =>
    day === today.getDate() &&
    viewMonth === today.getMonth() &&
    viewYear === today.getFullYear();

  const upcomingProjects = useMemo(() => {
    const now = Date.now();
    return projects
      .filter((p) => {
        const d = p.publishDate ?? p.productionDate;
        return d && d >= now;
      })
      .sort((a, b) => {
        const da = a.publishDate ?? a.productionDate ?? 0;
        const db = b.publishDate ?? b.productionDate ?? 0;
        return da - db;
      })
      .slice(0, 5);
  }, [projects]);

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
          カレンダー
        </Text>
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={[styles.calCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={styles.monthNav}>
            <TouchableOpacity onPress={prevMonth} style={styles.navBtn}>
              <Ionicons name="chevron-back" size={22} color={colors.foreground} />
            </TouchableOpacity>
            <Text style={[styles.monthLabel, { color: colors.foreground }]}>
              {viewYear}年 {MONTHS_JA[viewMonth]}
            </Text>
            <TouchableOpacity onPress={nextMonth} style={styles.navBtn}>
              <Ionicons name="chevron-forward" size={22} color={colors.foreground} />
            </TouchableOpacity>
          </View>

          <View style={styles.weekRow}>
            {WEEKDAYS.map((d, i) => (
              <Text
                key={d}
                style={[
                  styles.weekday,
                  {
                    color:
                      i === 0
                        ? "#ef4444"
                        : i === 6
                        ? "#60a5fa"
                        : colors.mutedForeground,
                    width: CELL_W,
                  },
                ]}
              >
                {d}
              </Text>
            ))}
          </View>

          <View style={styles.grid}>
            {cells.map((day, idx) => {
              if (!day) {
                return <View key={`e-${idx}`} style={{ width: CELL_W, height: CELL_W }} />;
              }
              const dayProjects = getProjectsForDay(day);
              const hasDot = dayProjects.length > 0;
              const todayFlag = isToday(day);
              const weekday = (firstWeekday + day - 1) % 7;
              return (
                <TouchableOpacity
                  key={day}
                  onPress={() => handleDayPress(day)}
                  activeOpacity={hasDot ? 0.7 : 1}
                  style={[
                    styles.dayCell,
                    {
                      width: CELL_W,
                      height: CELL_W,
                      backgroundColor: todayFlag ? colors.primary + "33" : "transparent",
                      borderRadius: CELL_W / 2,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.dayText,
                      {
                        color: todayFlag
                          ? colors.primary
                          : weekday === 0
                          ? "#ef4444"
                          : weekday === 6
                          ? "#60a5fa"
                          : colors.foreground,
                        fontFamily: todayFlag ? "Inter_700Bold" : "Inter_400Regular",
                      },
                    ]}
                  >
                    {day}
                  </Text>
                  {hasDot && (
                    <View style={styles.dotRow}>
                      {dayProjects.slice(0, 3).map((p, pi) => (
                        <View
                          key={pi}
                          style={[
                            styles.eventDot,
                            { backgroundColor: STATUS_COLORS[p.status ?? "drafting"] },
                          ]}
                        />
                      ))}
                    </View>
                  )}
                </TouchableOpacity>
              );
            })}
          </View>

          <View style={[styles.legend, { borderTopColor: colors.border }]}>
            {(Object.keys(STATUS_COLORS) as ProjectStatus[]).map((s) => (
              <View key={s} style={styles.legendItem}>
                <View style={[styles.legendDot, { backgroundColor: STATUS_COLORS[s] }]} />
                <Text style={[styles.legendText, { color: colors.mutedForeground }]}>
                  {STATUS_LABELS[s]}
                </Text>
              </View>
            ))}
          </View>
        </View>

        {upcomingProjects.length > 0 && (
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: colors.mutedForeground }]}>
              直近の予定
            </Text>
            {upcomingProjects.map((p) => {
              const dateTs = p.publishDate ?? p.productionDate ?? 0;
              const d = new Date(dateTs);
              const label = p.publishDate ? "公開" : "制作";
              return (
                <TouchableOpacity
                  key={p.id}
                  onPress={() => router.push(`/project/${p.id}`)}
                  style={[
                    styles.upcomingCard,
                    { backgroundColor: colors.card, borderColor: colors.border },
                  ]}
                >
                  <View
                    style={[
                      styles.upcomingDate,
                      { backgroundColor: STATUS_COLORS[p.status ?? "drafting"] + "22" },
                    ]}
                  >
                    <Text
                      style={[
                        styles.upcomingDateNum,
                        { color: STATUS_COLORS[p.status ?? "drafting"] },
                      ]}
                    >
                      {d.getDate()}
                    </Text>
                    <Text
                      style={[
                        styles.upcomingDateMon,
                        { color: STATUS_COLORS[p.status ?? "drafting"] },
                      ]}
                    >
                      {MONTHS_JA[d.getMonth()]}
                    </Text>
                  </View>
                  <View style={styles.upcomingInfo}>
                    <Text style={[styles.upcomingName, { color: colors.foreground }]} numberOfLines={1}>
                      {p.name}
                    </Text>
                    {p.sunoSongTitle ? (
                      <Text style={[styles.upcomingSub, { color: colors.accent }]} numberOfLines={1}>
                        {p.sunoSongTitle}
                      </Text>
                    ) : null}
                    <Text style={[styles.upcomingLabel, { color: colors.mutedForeground }]}>
                      {label}予定
                    </Text>
                  </View>
                  <View
                    style={[
                      styles.statusPill,
                      { backgroundColor: STATUS_COLORS[p.status ?? "drafting"] + "33" },
                    ]}
                  >
                    <Text
                      style={[
                        styles.statusPillText,
                        { color: STATUS_COLORS[p.status ?? "drafting"] },
                      ]}
                    >
                      {STATUS_LABELS[p.status ?? "drafting"]}
                    </Text>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        )}

        {projects.length === 0 && (
          <View style={styles.empty}>
            <MaterialCommunityIcons
              name="calendar-blank-outline"
              size={56}
              color={colors.mutedForeground}
            />
            <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>
              プロジェクトに制作日または公開日を{"\n"}設定するとカレンダーに表示されます
            </Text>
          </View>
        )}

        <View style={{ height: Platform.OS === "web" ? 34 : insets.bottom + 16 }} />
      </ScrollView>

      <Modal
        visible={daySheetVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setDaySheetVisible(false)}
      >
        <TouchableOpacity
          style={styles.backdrop}
          activeOpacity={1}
          onPress={() => setDaySheetVisible(false)}
        />
        <View
          style={[
            styles.sheet,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}
        >
          <View style={styles.sheetHandle} />
          <Text style={[styles.sheetTitle, { color: colors.foreground }]}>
            {viewYear}年{MONTHS_JA[viewMonth]}{selectedDay}日
          </Text>
          <ScrollView>
            {selectedProjects.map((p) => (
              <TouchableOpacity
                key={p.id}
                onPress={() => {
                  setDaySheetVisible(false);
                  router.push(`/project/${p.id}`);
                }}
                style={[styles.sheetItem, { borderBottomColor: colors.border }]}
              >
                <View
                  style={[
                    styles.sheetDot,
                    { backgroundColor: STATUS_COLORS[p.status ?? "drafting"] },
                  ]}
                />
                <View style={styles.sheetItemInfo}>
                  <Text style={[styles.sheetItemName, { color: colors.foreground }]}>
                    {p.name}
                  </Text>
                  {p.sunoSongTitle ? (
                    <Text style={[styles.sheetItemSub, { color: colors.accent }]}>
                      {p.sunoSongTitle}
                    </Text>
                  ) : null}
                </View>
                <View
                  style={[
                    styles.sheetStatus,
                    { backgroundColor: STATUS_COLORS[p.status ?? "drafting"] + "22" },
                  ]}
                >
                  <Text
                    style={[
                      styles.sheetStatusText,
                      { color: STATUS_COLORS[p.status ?? "drafting"] },
                    ]}
                  >
                    {STATUS_LABELS[p.status ?? "drafting"]}
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={16} color={colors.mutedForeground} />
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}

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
  calCard: {
    marginHorizontal: 16,
    borderRadius: 16,
    borderWidth: 1,
    overflow: "hidden",
    marginBottom: 16,
  },
  monthNav: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 8,
    paddingVertical: 12,
  },
  navBtn: {
    padding: 8,
  },
  monthLabel: {
    fontSize: 17,
    fontFamily: "Inter_700Bold",
  },
  weekRow: {
    flexDirection: "row",
    paddingHorizontal: 4,
    paddingBottom: 8,
  },
  weekday: {
    textAlign: "center",
    fontSize: 12,
    fontFamily: "Inter_600SemiBold",
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    paddingHorizontal: 4,
    paddingBottom: 8,
  },
  dayCell: {
    alignItems: "center",
    justifyContent: "center",
    paddingTop: 2,
  },
  dayText: {
    fontSize: 14,
    lineHeight: 18,
  },
  dotRow: {
    flexDirection: "row",
    gap: 2,
    marginTop: 1,
  },
  eventDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
  },
  legend: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 16,
    paddingVertical: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  legendItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  legendText: {
    fontSize: 11,
    fontFamily: "Inter_400Regular",
  },
  section: {
    paddingHorizontal: 16,
    marginBottom: 16,
    gap: 8,
  },
  sectionTitle: {
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
    textTransform: "uppercase",
    letterSpacing: 0.8,
    marginBottom: 4,
  },
  upcomingCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderRadius: 12,
    borderWidth: 1,
    padding: 12,
  },
  upcomingDate: {
    width: 44,
    height: 44,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  upcomingDateNum: {
    fontSize: 18,
    fontFamily: "Inter_700Bold",
    lineHeight: 22,
  },
  upcomingDateMon: {
    fontSize: 9,
    fontFamily: "Inter_500Medium",
  },
  upcomingInfo: {
    flex: 1,
    gap: 1,
  },
  upcomingName: {
    fontSize: 14,
    fontFamily: "Inter_600SemiBold",
  },
  upcomingSub: {
    fontSize: 11,
    fontFamily: "Inter_400Regular",
  },
  upcomingLabel: {
    fontSize: 10,
    fontFamily: "Inter_400Regular",
  },
  statusPill: {
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  statusPillText: {
    fontSize: 10,
    fontFamily: "Inter_700Bold",
  },
  empty: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 48,
    paddingHorizontal: 32,
    gap: 12,
  },
  emptyText: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
    lineHeight: 20,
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
    paddingTop: 12,
    maxHeight: "55%",
  },
  sheetHandle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: "#555",
    alignSelf: "center",
    marginBottom: 12,
  },
  sheetTitle: {
    fontSize: 16,
    fontFamily: "Inter_700Bold",
    textAlign: "center",
    marginBottom: 12,
    paddingHorizontal: 16,
  },
  sheetItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  sheetDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  sheetItemInfo: {
    flex: 1,
    gap: 2,
  },
  sheetItemName: {
    fontSize: 14,
    fontFamily: "Inter_600SemiBold",
  },
  sheetItemSub: {
    fontSize: 11,
    fontFamily: "Inter_400Regular",
  },
  sheetStatus: {
    borderRadius: 6,
    paddingHorizontal: 7,
    paddingVertical: 3,
  },
  sheetStatusText: {
    fontSize: 10,
    fontFamily: "Inter_700Bold",
  },
});
