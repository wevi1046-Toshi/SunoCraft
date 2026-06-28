import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:photo_manager/photo_manager.dart';
import 'package:shared_preferences/shared_preferences.dart';

import '../models/models.dart';

class LibraryProvider extends ChangeNotifier {
  List<AssetEntity> _allAssets = [];
  final Map<String, AssetMeta> _meta = {};
  String _searchQuery = '';
  String? _activeTag;
  bool _favoritesOnly = false;
  final Set<String> _selectedIds = {};
  bool _loading = false;
  PermissionState _permissionState = PermissionState.notDetermined;
  List<List<AssetEntity>> _duplicateGroups = [];

  static const _metaKey = 'asset_meta_v1';

  // ─── Getters ──────────────────────────────────────────────────────────────

  bool get loading => _loading;
  PermissionState get permissionState => _permissionState;
  bool get hasPermission =>
      _permissionState == PermissionState.authorized ||
      _permissionState == PermissionState.limited;
  List<AssetEntity> get allAssets => _allAssets;
  Set<String> get selectedIds => Set.unmodifiable(_selectedIds);
  bool get selectionMode => _selectedIds.isNotEmpty;
  String get searchQuery => _searchQuery;
  String? get activeTag => _activeTag;
  bool get favoritesOnly => _favoritesOnly;
  List<List<AssetEntity>> get duplicateGroups => _duplicateGroups;

  List<String> get allTags {
    final tags = <String>{};
    for (final m in _meta.values) {
      tags.addAll(m.tags);
    }
    return tags.toList()..sort();
  }

  List<AssetEntity> get filteredAssets {
    return _allAssets.where((asset) {
      final meta = _meta[asset.id];
      if (_favoritesOnly && !(meta?.isFavorite ?? false)) return false;
      if (_activeTag != null) {
        if (!(meta?.tags.contains(_activeTag) ?? false)) return false;
      }
      if (_searchQuery.isNotEmpty) {
        final title = (asset.title ?? '').toLowerCase();
        if (!title.contains(_searchQuery.toLowerCase())) return false;
      }
      return true;
    }).toList();
  }

  bool isFavorite(String id) => _meta[id]?.isFavorite ?? false;
  List<String> getTagsFor(String id) => List.unmodifiable(_meta[id]?.tags ?? []);
  AssetEntity? getAssetById(String id) {
    try {
      return _allAssets.firstWhere((a) => a.id == id);
    } catch (_) {
      return null;
    }
  }

  // ─── Init ─────────────────────────────────────────────────────────────────

  Future<void> _loadMeta() async {
    final prefs = await SharedPreferences.getInstance();
    final raw = prefs.getString(_metaKey);
    if (raw != null) {
      final list = jsonDecode(raw) as List;
      for (final item in list) {
        final m = AssetMeta.fromJson(item as Map<String, dynamic>);
        _meta[m.id] = m;
      }
    }
  }

  Future<void> _saveMeta() async {
    final prefs = await SharedPreferences.getInstance();
    final list = _meta.values.map((m) => m.toJson()).toList();
    await prefs.setString(_metaKey, jsonEncode(list));
  }

  // ─── Permission ───────────────────────────────────────────────────────────

  Future<void> checkAndLoad() async {
    await _loadMeta();
    final ps = await PhotoManager.requestPermissionExtend();
    _permissionState = ps;
    if (hasPermission) {
      await loadAssets();
    }
    notifyListeners();
  }

  Future<void> requestPermission() async {
    final ps = await PhotoManager.requestPermissionExtend();
    _permissionState = ps;
    if (hasPermission) {
      await loadAssets();
    }
    notifyListeners();
  }

  // ─── Load Assets ──────────────────────────────────────────────────────────

  Future<void> loadAssets() async {
    _loading = true;
    notifyListeners();
    try {
      final albums = await PhotoManager.getAssetPathList(
        type: RequestType.image,
        filterOption: FilterOptionGroup(
          orders: [
            const OrderOption(type: OrderOptionType.createDate, asc: false),
          ],
        ),
      );
      if (albums.isEmpty) {
        _allAssets = [];
      } else {
        // "すべて" アルバムから最大3000枚
        final all = albums.first;
        final count = await all.assetCountAsync;
        final assets = await all.getAssetListPaged(
          page: 0,
          size: count.clamp(0, 3000),
        );
        _allAssets = assets;
      }
    } catch (e) {
      debugPrint('loadAssets error: $e');
    }
    _loading = false;
    notifyListeners();
  }

  // ─── Filter ───────────────────────────────────────────────────────────────

  void setSearchQuery(String q) {
    _searchQuery = q;
    notifyListeners();
  }

  void setActiveTag(String? tag) {
    _activeTag = _activeTag == tag ? null : tag;
    notifyListeners();
  }

  void setFavoritesOnly(bool v) {
    _favoritesOnly = v;
    notifyListeners();
  }

  // ─── Selection ────────────────────────────────────────────────────────────

  void toggleSelect(String id) {
    if (_selectedIds.contains(id)) {
      _selectedIds.remove(id);
    } else {
      _selectedIds.add(id);
    }
    notifyListeners();
  }

  void clearSelection() {
    _selectedIds.clear();
    notifyListeners();
  }

  void selectAll() {
    for (final a in filteredAssets) {
      _selectedIds.add(a.id);
    }
    notifyListeners();
  }

  // ─── Favorites / Tags ─────────────────────────────────────────────────────

  AssetMeta _getOrCreate(String id) =>
      _meta.putIfAbsent(id, () => AssetMeta(id: id));

  void toggleFavorite(String id) {
    final m = _getOrCreate(id);
    m.isFavorite = !m.isFavorite;
    _saveMeta();
    notifyListeners();
  }

  void favoriteAll(List<String> ids) {
    for (final id in ids) {
      _getOrCreate(id).isFavorite = true;
    }
    _saveMeta();
    notifyListeners();
  }

  void addTag(String assetId, String tag) {
    final m = _getOrCreate(assetId);
    if (!m.tags.contains(tag)) {
      m.tags.add(tag);
      _saveMeta();
      notifyListeners();
    }
  }

  void addTagToMany(List<String> ids, String tag) {
    for (final id in ids) {
      final m = _getOrCreate(id);
      if (!m.tags.contains(tag)) m.tags.add(tag);
    }
    _saveMeta();
    notifyListeners();
  }

  void removeTag(String assetId, String tag) {
    _meta[assetId]?.tags.remove(tag);
    _saveMeta();
    notifyListeners();
  }

  void removeGlobalTag(String tag) {
    for (final m in _meta.values) {
      m.tags.remove(tag);
    }
    _saveMeta();
    notifyListeners();
  }

  // ─── Duplicate Detection ──────────────────────────────────────────────────

  Future<void> detectDuplicates() async {
    final Map<String, List<AssetEntity>> byName = {};
    for (final asset in _allAssets) {
      final key = asset.title ?? '';
      if (key.isNotEmpty) {
        byName.putIfAbsent(key, () => []).add(asset);
      }
    }
    _duplicateGroups =
        byName.values.where((list) => list.length > 1).toList();
    notifyListeners();
  }

  // ─── Bulk Delete ──────────────────────────────────────────────────────────

  Future<bool> deleteAssets(List<String> ids) async {
    try {
      await PhotoManager.editor.deleteWithIds(ids);
      _allAssets.removeWhere((a) => ids.contains(a.id));
      for (final id in ids) {
        _meta.remove(id);
      }
      _selectedIds.removeAll(ids);
      _saveMeta();
      notifyListeners();
      return true;
    } catch (e) {
      debugPrint('deleteAssets error: $e');
      return false;
    }
  }
}
