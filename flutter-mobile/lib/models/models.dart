import 'dart:convert';
import 'package:uuid/uuid.dart';

const _uuid = Uuid();

// ─────────────────────────── StatRecord ───────────────────────────────────

class StatRecord {
  final DateTime date;
  final int plays;
  final int likes;
  final int comments;

  const StatRecord({
    required this.date,
    required this.plays,
    required this.likes,
    required this.comments,
  });

  Map<String, dynamic> toJson() => {
        'date': date.millisecondsSinceEpoch,
        'plays': plays,
        'likes': likes,
        'comments': comments,
      };

  factory StatRecord.fromJson(Map<String, dynamic> j) => StatRecord(
        date: DateTime.fromMillisecondsSinceEpoch(j['date'] as int),
        plays: (j['plays'] as int?) ?? 0,
        likes: (j['likes'] as int?) ?? 0,
        comments: (j['comments'] as int?) ?? 0,
      );
}

// ─────────────────────────── Project ──────────────────────────────────────

class Project {
  final String id;
  String name;
  String description;
  List<String> assetIds; // photo_manager AssetEntity IDs
  String? coverAssetId;
  List<String> tags;
  final DateTime createdAt;
  DateTime updatedAt;
  String? sunoUrl;
  String? sunoSongTitle;
  String status; // 'drafting' | 'published' | 'completed'
  String lyrics;
  String? hookVideoPath;
  String? finishedSongNote;
  DateTime? productionDate;
  DateTime? publishDate;
  List<StatRecord> stats;

  Project({
    String? id,
    required this.name,
    this.description = '',
    List<String>? assetIds,
    this.coverAssetId,
    List<String>? tags,
    DateTime? createdAt,
    DateTime? updatedAt,
    this.sunoUrl,
    this.sunoSongTitle,
    this.status = 'drafting',
    this.lyrics = '',
    this.hookVideoPath,
    this.finishedSongNote,
    this.productionDate,
    this.publishDate,
    List<StatRecord>? stats,
  })  : id = id ?? _uuid.v4(),
        assetIds = assetIds ?? [],
        tags = tags ?? [],
        createdAt = createdAt ?? DateTime.now(),
        updatedAt = updatedAt ?? DateTime.now(),
        stats = stats ?? [];

  StatRecord? get latestStat => stats.isEmpty ? null : stats.last;

  Map<String, dynamic> toJson() => {
        'id': id,
        'name': name,
        'description': description,
        'assetIds': assetIds,
        'coverAssetId': coverAssetId,
        'tags': tags,
        'createdAt': createdAt.millisecondsSinceEpoch,
        'updatedAt': updatedAt.millisecondsSinceEpoch,
        'sunoUrl': sunoUrl,
        'sunoSongTitle': sunoSongTitle,
        'status': status,
        'lyrics': lyrics,
        'hookVideoPath': hookVideoPath,
        'finishedSongNote': finishedSongNote,
        'productionDate': productionDate?.millisecondsSinceEpoch,
        'publishDate': publishDate?.millisecondsSinceEpoch,
        'stats': stats.map((s) => s.toJson()).toList(),
      };

  factory Project.fromJson(Map<String, dynamic> j) => Project(
        id: j['id'] as String,
        name: j['name'] as String? ?? '',
        description: j['description'] as String? ?? '',
        assetIds: List<String>.from(j['assetIds'] as List? ?? []),
        coverAssetId: j['coverAssetId'] as String?,
        tags: List<String>.from(j['tags'] as List? ?? []),
        createdAt: DateTime.fromMillisecondsSinceEpoch(j['createdAt'] as int),
        updatedAt: DateTime.fromMillisecondsSinceEpoch(j['updatedAt'] as int),
        sunoUrl: j['sunoUrl'] as String?,
        sunoSongTitle: j['sunoSongTitle'] as String?,
        status: j['status'] as String? ?? 'drafting',
        lyrics: j['lyrics'] as String? ?? '',
        hookVideoPath: j['hookVideoPath'] as String?,
        finishedSongNote: j['finishedSongNote'] as String?,
        productionDate: j['productionDate'] != null
            ? DateTime.fromMillisecondsSinceEpoch(j['productionDate'] as int)
            : null,
        publishDate: j['publishDate'] != null
            ? DateTime.fromMillisecondsSinceEpoch(j['publishDate'] as int)
            : null,
        stats: (j['stats'] as List? ?? [])
            .map((s) => StatRecord.fromJson(s as Map<String, dynamic>))
            .toList(),
      );
}

// ─────────────────────────── XTemplate ────────────────────────────────────

class XTemplate {
  final String id;
  String name;
  String content;
  final DateTime createdAt;

  XTemplate({
    String? id,
    required this.name,
    required this.content,
    DateTime? createdAt,
  })  : id = id ?? _uuid.v4(),
        createdAt = createdAt ?? DateTime.now();

  Map<String, dynamic> toJson() => {
        'id': id,
        'name': name,
        'content': content,
        'createdAt': createdAt.millisecondsSinceEpoch,
      };

  factory XTemplate.fromJson(Map<String, dynamic> j) => XTemplate(
        id: j['id'] as String,
        name: j['name'] as String? ?? '',
        content: j['content'] as String? ?? '',
        createdAt: DateTime.fromMillisecondsSinceEpoch(j['createdAt'] as int),
      );
}

// ─────────────────────────── XPostHistory ─────────────────────────────────

class XPostHistory {
  final String id;
  final String text;
  final List<String> imagePaths;
  final List<String> hashtags;
  final DateTime sentAt;

  XPostHistory({
    String? id,
    required this.text,
    List<String>? imagePaths,
    List<String>? hashtags,
    DateTime? sentAt,
  })  : id = id ?? _uuid.v4(),
        imagePaths = imagePaths ?? [],
        hashtags = hashtags ?? [],
        sentAt = sentAt ?? DateTime.now();

  Map<String, dynamic> toJson() => {
        'id': id,
        'text': text,
        'imagePaths': imagePaths,
        'hashtags': hashtags,
        'sentAt': sentAt.millisecondsSinceEpoch,
      };

  factory XPostHistory.fromJson(Map<String, dynamic> j) => XPostHistory(
        id: j['id'] as String,
        text: j['text'] as String? ?? '',
        imagePaths: List<String>.from(j['imagePaths'] as List? ?? []),
        hashtags: List<String>.from(j['hashtags'] as List? ?? []),
        sentAt: DateTime.fromMillisecondsSinceEpoch(j['sentAt'] as int),
      );
}

// ─────────────────────────── DuplicateGroup ───────────────────────────────

class DuplicateGroup {
  final List<String> assetIds; // AssetEntity IDs
  const DuplicateGroup(this.assetIds);
}

// ─────────────────────────── AssetMeta ────────────────────────────────────

/// Metadata we store per asset in SharedPreferences
class AssetMeta {
  final String id;
  bool isFavorite;
  List<String> tags;

  AssetMeta({
    required this.id,
    this.isFavorite = false,
    List<String>? tags,
  }) : tags = tags ?? [];

  Map<String, dynamic> toJson() => {
        'id': id,
        'isFavorite': isFavorite,
        'tags': tags,
      };

  factory AssetMeta.fromJson(Map<String, dynamic> j) => AssetMeta(
        id: j['id'] as String,
        isFavorite: j['isFavorite'] as bool? ?? false,
        tags: List<String>.from(j['tags'] as List? ?? []),
      );
}
