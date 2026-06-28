import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:shared_preferences/shared_preferences.dart';

import '../models/models.dart';

class ProjectProvider extends ChangeNotifier {
  List<Project> _projects = [];
  List<XTemplate> _templates = [];
  List<XPostHistory> _postHistory = [];
  Set<String> _savedHashtags = {};

  static const _projectsKey = 'projects_v2';
  static const _templatesKey = 'x_templates_v1';
  static const _historyKey = 'x_post_history_v1';
  static const _hashtagsKey = 'saved_hashtags_v1';

  // ─── Getters ──────────────────────────────────────────────────────────────

  List<Project> get projects => List.unmodifiable(_projects);
  List<XTemplate> get templates => List.unmodifiable(_templates);
  List<XPostHistory> get postHistory => List.unmodifiable(_postHistory);
  List<String> get savedHashtags => _savedHashtags.toList()..sort();

  List<Project> byStatus(String status) =>
      _projects.where((p) => p.status == status).toList();

  Project? getById(String id) {
    try {
      return _projects.firstWhere((p) => p.id == id);
    } catch (_) {
      return null;
    }
  }

  List<Project> getProjectsForDate(DateTime day) {
    return _projects.where((p) {
      bool match = false;
      if (p.productionDate != null) {
        final d = p.productionDate!;
        if (d.year == day.year && d.month == day.month && d.day == day.day) {
          match = true;
        }
      }
      if (p.publishDate != null && !match) {
        final d = p.publishDate!;
        if (d.year == day.year && d.month == day.month && d.day == day.day) {
          match = true;
        }
      }
      return match;
    }).toList();
  }

  // ─── Init ─────────────────────────────────────────────────────────────────

  Future<void> init() async {
    final prefs = await SharedPreferences.getInstance();

    // Projects
    final pRaw = prefs.getString(_projectsKey);
    if (pRaw != null) {
      final list = jsonDecode(pRaw) as List;
      _projects = list
          .map((j) => Project.fromJson(j as Map<String, dynamic>))
          .toList();
    }

    // Templates
    final tRaw = prefs.getString(_templatesKey);
    if (tRaw != null) {
      final list = jsonDecode(tRaw) as List;
      _templates = list
          .map((j) => XTemplate.fromJson(j as Map<String, dynamic>))
          .toList();
    } else {
      _templates = _defaultTemplates();
    }

    // Post History
    final hRaw = prefs.getString(_historyKey);
    if (hRaw != null) {
      final list = jsonDecode(hRaw) as List;
      _postHistory = list
          .map((j) => XPostHistory.fromJson(j as Map<String, dynamic>))
          .toList();
    }

    // Hashtags
    final htRaw = prefs.getStringList(_hashtagsKey);
    if (htRaw != null) _savedHashtags = htRaw.toSet();
  }

  List<XTemplate> _defaultTemplates() => [
        XTemplate(
          name: '新曲リリース',
          content: '🎵 新曲公開しました！\n\n{{タイトル}}\n\n#Suno #AIMusic #音楽生成',
        ),
        XTemplate(
          name: '制作過程シェア',
          content:
              '制作中の楽曲のジャケット画像です✨\n\n{{説明}}\n\n#Suno #AIArt #音楽制作',
        ),
        XTemplate(
          name: '完成報告',
          content:
              '完成しました！\n\n曲名: {{タイトル}}\nジャンル: {{ジャンル}}\n\n#Suno #AI楽曲 #音楽',
        ),
        XTemplate(
          name: 'フック動画シェア',
          content:
              '🎬 新曲のHook動画を公開！\n\n{{タイトル}}\n\n#Suno #AIMusic #Hook',
        ),
      ];

  // ─── Save ─────────────────────────────────────────────────────────────────

  Future<void> _save() async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString(
      _projectsKey,
      jsonEncode(_projects.map((p) => p.toJson()).toList()),
    );
  }

  Future<void> _saveTemplates() async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString(
      _templatesKey,
      jsonEncode(_templates.map((t) => t.toJson()).toList()),
    );
  }

  Future<void> _saveHistory() async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString(
      _historyKey,
      jsonEncode(_postHistory.map((h) => h.toJson()).toList()),
    );
  }

  Future<void> _saveHashtags() async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setStringList(_hashtagsKey, _savedHashtags.toList());
  }

  // ─── Projects CRUD ────────────────────────────────────────────────────────

  Future<Project> createProject(String name, {String description = ''}) async {
    final p = Project(name: name, description: description);
    _projects.insert(0, p);
    await _save();
    notifyListeners();
    return p;
  }

  Future<void> updateProject(String id, {
    String? name,
    String? description,
    String? sunoUrl,
    String? sunoSongTitle,
    String? status,
    String? lyrics,
    String? hookVideoPath,
    String? finishedSongNote,
    DateTime? productionDate,
    DateTime? publishDate,
    List<String>? assetIds,
    String? coverAssetId,
    List<String>? tags,
  }) async {
    final idx = _projects.indexWhere((p) => p.id == id);
    if (idx < 0) return;
    final p = _projects[idx];
    if (name != null) p.name = name;
    if (description != null) p.description = description;
    if (sunoUrl != null) p.sunoUrl = sunoUrl.isEmpty ? null : sunoUrl;
    if (sunoSongTitle != null) p.sunoSongTitle = sunoSongTitle.isEmpty ? null : sunoSongTitle;
    if (status != null) p.status = status;
    if (lyrics != null) p.lyrics = lyrics;
    if (hookVideoPath != null) p.hookVideoPath = hookVideoPath.isEmpty ? null : hookVideoPath;
    if (finishedSongNote != null) p.finishedSongNote = finishedSongNote.isEmpty ? null : finishedSongNote;
    if (productionDate != null) p.productionDate = productionDate;
    if (publishDate != null) p.publishDate = publishDate;
    if (assetIds != null) p.assetIds = assetIds;
    if (coverAssetId != null) p.coverAssetId = coverAssetId.isEmpty ? null : coverAssetId;
    if (tags != null) p.tags = tags;
    p.updatedAt = DateTime.now();
    await _save();
    notifyListeners();
  }

  Future<void> deleteProject(String id) async {
    _projects.removeWhere((p) => p.id == id);
    await _save();
    notifyListeners();
  }

  void addAssetToProject(String projectId, String assetId) {
    final p = getById(projectId);
    if (p == null) return;
    if (!p.assetIds.contains(assetId)) {
      p.assetIds.add(assetId);
      p.coverAssetId ??= assetId;
      p.updatedAt = DateTime.now();
      _save();
      notifyListeners();
    }
  }

  void removeAssetFromProject(String projectId, String assetId) {
    final p = getById(projectId);
    if (p == null) return;
    p.assetIds.remove(assetId);
    if (p.coverAssetId == assetId) {
      p.coverAssetId = p.assetIds.isEmpty ? null : p.assetIds.first;
    }
    p.updatedAt = DateTime.now();
    _save();
    notifyListeners();
  }

  void addStatRecord(String projectId, int plays, int likes, int comments) {
    final p = getById(projectId);
    if (p == null) return;
    p.stats.add(StatRecord(
      date: DateTime.now(),
      plays: plays,
      likes: likes,
      comments: comments,
    ));
    p.updatedAt = DateTime.now();
    _save();
    notifyListeners();
  }

  // ─── Templates CRUD ───────────────────────────────────────────────────────

  Future<void> createTemplate(String name, String content) async {
    _templates.insert(0, XTemplate(name: name, content: content));
    await _saveTemplates();
    notifyListeners();
  }

  Future<void> updateTemplate(String id, {String? name, String? content}) async {
    final t = _templates.firstWhere((t) => t.id == id);
    if (name != null) t.name = name;
    if (content != null) t.content = content;
    await _saveTemplates();
    notifyListeners();
  }

  Future<void> deleteTemplate(String id) async {
    _templates.removeWhere((t) => t.id == id);
    await _saveTemplates();
    notifyListeners();
  }

  // ─── Post History ─────────────────────────────────────────────────────────

  Future<void> addPostHistory(String text, {
    List<String>? imagePaths,
    List<String>? hashtags,
  }) async {
    _postHistory.insert(
      0,
      XPostHistory(text: text, imagePaths: imagePaths, hashtags: hashtags),
    );
    if (_postHistory.length > 50) _postHistory = _postHistory.take(50).toList();
    await _saveHistory();
    notifyListeners();
  }

  Future<void> clearHistory() async {
    _postHistory.clear();
    await _saveHistory();
    notifyListeners();
  }

  // ─── Hashtags ─────────────────────────────────────────────────────────────

  Future<void> saveHashtag(String tag) async {
    _savedHashtags.add(tag);
    await _saveHashtags();
    notifyListeners();
  }

  Future<void> removeHashtag(String tag) async {
    _savedHashtags.remove(tag);
    await _saveHashtags();
    notifyListeners();
  }
}
