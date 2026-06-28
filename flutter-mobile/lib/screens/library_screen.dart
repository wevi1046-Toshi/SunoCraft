import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:photo_manager/photo_manager.dart';
import 'package:provider/provider.dart';

import '../providers/library_provider.dart';
import '../providers/project_provider.dart';
import '../widgets/photo_grid.dart';
import '../widgets/filter_bar.dart';

class LibraryScreen extends StatefulWidget {
  const LibraryScreen({super.key});

  @override
  State<LibraryScreen> createState() => _LibraryScreenState();
}

class _LibraryScreenState extends State<LibraryScreen> {
  bool _searchVisible = false;
  final _searchController = TextEditingController();

  @override
  void dispose() {
    _searchController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final library = context.watch<LibraryProvider>();
    final cs = Theme.of(context).colorScheme;

    if (!library.hasPermission &&
        library.permissionState != PermissionState.notDetermined) {
      return _PermissionDeniedView(onRequest: () => library.requestPermission());
    }

    if (library.permissionState == PermissionState.notDetermined) {
      return _PermissionRequestView(onRequest: () => library.requestPermission());
    }

    final filtered = library.filteredAssets;
    final inSelection = library.selectionMode;

    return Scaffold(
      appBar: AppBar(
        title: inSelection
            ? Text('${library.selectedIds.length}件選択中')
            : _searchVisible
                ? TextField(
                    controller: _searchController,
                    autofocus: true,
                    decoration: const InputDecoration(
                      hintText: 'ファイル名で検索',
                      border: InputBorder.none,
                    ),
                    onChanged: library.setSearchQuery,
                  )
                : const Text('ライブラリ'),
        actions: [
          if (inSelection) ...[
            IconButton(
              onPressed: library.selectAll,
              icon: const Icon(Icons.select_all),
              tooltip: '全選択',
            ),
            IconButton(
              onPressed: library.clearSelection,
              icon: const Icon(Icons.close),
              tooltip: '選択解除',
            ),
          ] else ...[
            IconButton(
              icon: Icon(_searchVisible ? Icons.search_off : Icons.search),
              onPressed: () {
                setState(() {
                  _searchVisible = !_searchVisible;
                  if (!_searchVisible) {
                    _searchController.clear();
                    library.setSearchQuery('');
                  }
                });
              },
            ),
            IconButton(
              icon: const Icon(Icons.copy_all_outlined),
              tooltip: '重複検出',
              onPressed: () async {
                await library.detectDuplicates();
                if (library.duplicateGroups.isNotEmpty && context.mounted) {
                  _showDuplicatesDialog(context, library);
                } else if (context.mounted) {
                  ScaffoldMessenger.of(context).showSnackBar(
                    const SnackBar(content: Text('重複画像は見つかりませんでした')),
                  );
                }
              },
            ),
          ],
        ],
      ),
      body: Column(
        children: [
          FilterBar(
            tags: library.allTags,
            activeTag: library.activeTag,
            favoritesOnly: library.favoritesOnly,
            onTagTap: library.setActiveTag,
            onFavoritesTap: () => library.setFavoritesOnly(!library.favoritesOnly),
          ),
          if (library.duplicateGroups.isNotEmpty)
            _DuplicateBanner(
              count: library.duplicateGroups.length,
              onTap: () => _showDuplicatesDialog(context, library),
            ),
          Expanded(
            child: library.loading
                ? const Center(child: CircularProgressIndicator())
                : filtered.isEmpty
                    ? _EmptyView(
                        hasFilter: library.searchQuery.isNotEmpty ||
                            library.activeTag != null ||
                            library.favoritesOnly,
                      )
                    : PhotoGrid(
                        assets: filtered,
                        selectedIds: library.selectedIds,
                        selectionMode: inSelection,
                        onTap: (asset) {
                          if (inSelection) {
                            library.toggleSelect(asset.id);
                          } else {
                            _openPhotoDetail(context, asset, library);
                          }
                        },
                        onLongPress: (asset) {
                          HapticFeedback.mediumImpact();
                          library.toggleSelect(asset.id);
                        },
                      ),
          ),
        ],
      ),
      floatingActionButton: inSelection
          ? FloatingActionButton.extended(
              onPressed: () => _showBulkActions(context, library),
              icon: const Icon(Icons.more_horiz),
              label: Text('${library.selectedIds.length}件'),
            )
          : null,
    );
  }

  void _openPhotoDetail(
    BuildContext context,
    AssetEntity asset,
    LibraryProvider library,
  ) {
    Navigator.of(context).push(
      MaterialPageRoute(
        builder: (_) => PhotoDetailScreen(asset: asset),
      ),
    );
  }

  void _showBulkActions(BuildContext context, LibraryProvider library) {
    final selectedList = library.selectedIds.toList();
    showModalBottomSheet(
      context: context,
      builder: (ctx) {
        return SafeArea(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              ListTile(
                leading: const Icon(Icons.favorite),
                title: const Text('お気に入りに追加'),
                onTap: () {
                  library.favoriteAll(selectedList);
                  library.clearSelection();
                  Navigator.pop(ctx);
                },
              ),
              ListTile(
                leading: const Icon(Icons.label),
                title: const Text('タグを追加'),
                onTap: () {
                  Navigator.pop(ctx);
                  _showTagSheet(context, library, selectedList);
                },
              ),
              ListTile(
                leading: const Icon(Icons.folder),
                title: const Text('プロジェクトに追加'),
                onTap: () {
                  Navigator.pop(ctx);
                  _showProjectSheet(context, library, selectedList);
                },
              ),
              ListTile(
                leading: Icon(Icons.delete, color: Theme.of(context).colorScheme.error),
                title: Text(
                  '削除 (${selectedList.length}件)',
                  style: TextStyle(color: Theme.of(context).colorScheme.error),
                ),
                onTap: () {
                  Navigator.pop(ctx);
                  _confirmDelete(context, library, selectedList);
                },
              ),
            ],
          ),
        );
      },
    );
  }

  void _showTagSheet(BuildContext context, LibraryProvider library, List<String> ids) {
    final controller = TextEditingController();
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      builder: (ctx) {
        return Padding(
          padding: EdgeInsets.fromLTRB(
            16, 16, 16, MediaQuery.of(ctx).viewInsets.bottom + 16,
          ),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const Text('タグを追加', style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold)),
              const SizedBox(height: 12),
              TextField(
                controller: controller,
                decoration: const InputDecoration(hintText: 'タグ名を入力'),
                autofocus: true,
                onSubmitted: (v) {
                  if (v.trim().isNotEmpty) {
                    library.addTagToMany(ids, v.trim());
                    library.clearSelection();
                    Navigator.pop(ctx);
                  }
                },
              ),
              const SizedBox(height: 8),
              Wrap(
                spacing: 6,
                children: library.allTags.map((tag) {
                  return ActionChip(
                    label: Text(tag),
                    onPressed: () {
                      library.addTagToMany(ids, tag);
                      library.clearSelection();
                      Navigator.pop(ctx);
                    },
                  );
                }).toList(),
              ),
            ],
          ),
        );
      },
    );
  }

  void _showProjectSheet(BuildContext context, LibraryProvider library, List<String> ids) {
    final projects = context.read<ProjectProvider>().projects;
    showModalBottomSheet(
      context: context,
      builder: (ctx) {
        return SafeArea(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              const Padding(
                padding: EdgeInsets.all(16),
                child: Text('プロジェクトに追加', style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold)),
              ),
              if (projects.isEmpty)
                const Padding(
                  padding: EdgeInsets.all(24),
                  child: Text('プロジェクトがありません', style: TextStyle(color: Colors.grey)),
                )
              else
                ...projects.map((p) => ListTile(
                  leading: const Icon(Icons.folder),
                  title: Text(p.name),
                  subtitle: p.sunoSongTitle != null ? Text(p.sunoSongTitle!) : null,
                  onTap: () {
                    final pp = context.read<ProjectProvider>();
                    for (final id in ids) {
                      pp.addAssetToProject(p.id, id);
                    }
                    library.clearSelection();
                    Navigator.pop(ctx);
                    ScaffoldMessenger.of(context).showSnackBar(
                      SnackBar(content: Text('${p.name}に追加しました')),
                    );
                  },
                )),
            ],
          ),
        );
      },
    );
  }

  void _confirmDelete(BuildContext context, LibraryProvider library, List<String> ids) {
    showDialog(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('削除の確認'),
        content: Text('${ids.length}件の画像を削除しますか？\nこの操作は元に戻せません。'),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('キャンセル')),
          FilledButton(
            style: FilledButton.styleFrom(backgroundColor: Theme.of(context).colorScheme.error),
            onPressed: () async {
              Navigator.pop(ctx);
              await library.deleteAssets(ids);
              library.clearSelection();
            },
            child: const Text('削除'),
          ),
        ],
      ),
    );
  }

  void _showDuplicatesDialog(BuildContext context, LibraryProvider library) {
    showDialog(
      context: context,
      builder: (ctx) => AlertDialog(
        title: Text('重複候補 ${library.duplicateGroups.length}組'),
        content: SizedBox(
          width: double.maxFinite,
          height: 300,
          child: ListView.builder(
            itemCount: library.duplicateGroups.length,
            itemBuilder: (_, i) {
              final group = library.duplicateGroups[i];
              return ListTile(
                leading: ClipRRect(
                  borderRadius: BorderRadius.circular(4),
                  child: AssetEntityImage(
                    group.first,
                    isOriginal: false,
                    thumbnailSize: const ThumbnailSize.square(60),
                    fit: BoxFit.cover,
                    width: 40,
                    height: 40,
                  ),
                ),
                title: Text(group.first.title ?? '不明'),
                subtitle: Text('${group.length}枚の重複'),
              );
            },
          ),
        ),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('閉じる')),
        ],
      ),
    );
  }
}

class PhotoDetailScreen extends StatefulWidget {
  final AssetEntity asset;
  const PhotoDetailScreen({super.key, required this.asset});

  @override
  State<PhotoDetailScreen> createState() => _PhotoDetailScreenState();
}

class _PhotoDetailScreenState extends State<PhotoDetailScreen> {
  @override
  Widget build(BuildContext context) {
    final library = context.watch<LibraryProvider>();
    final isFav = library.isFavorite(widget.asset.id);
    final tags = library.getTagsFor(widget.asset.id);

    return Scaffold(
      backgroundColor: Colors.black,
      appBar: AppBar(
        backgroundColor: Colors.black,
        foregroundColor: Colors.white,
        actions: [
          IconButton(
            icon: Icon(isFav ? Icons.favorite : Icons.favorite_border, color: isFav ? Colors.red : Colors.white),
            onPressed: () => library.toggleFavorite(widget.asset.id),
          ),
        ],
      ),
      body: Column(
        children: [
          Expanded(
            child: Center(
              child: InteractiveViewer(
                child: AssetEntityImage(
                  widget.asset,
                  isOriginal: true,
                  fit: BoxFit.contain,
                ),
              ),
            ),
          ),
          Container(
            color: const Color(0xFF1A1A2E),
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(widget.asset.title ?? '不明',
                    style: const TextStyle(color: Colors.white, fontWeight: FontWeight.bold)),
                const SizedBox(height: 4),
                FutureBuilder<String?>(
                  future: _getFileSize(),
                  builder: (_, snap) => Text(
                    '${widget.asset.width}×${widget.asset.height}  ${snap.data ?? ""}',
                    style: const TextStyle(color: Colors.grey, fontSize: 12),
                  ),
                ),
                if (tags.isNotEmpty) ...[
                  const SizedBox(height: 8),
                  Wrap(
                    spacing: 4,
                    children: tags
                        .map((t) => Chip(
                              label: Text(t, style: const TextStyle(fontSize: 11)),
                              deleteIcon: const Icon(Icons.close, size: 14),
                              onDeleted: () => library.removeTag(widget.asset.id, t),
                            ))
                        .toList(),
                  ),
                ],
              ],
            ),
          ),
        ],
      ),
    );
  }

  Future<String?> _getFileSize() async {
    final file = await widget.asset.file;
    if (file == null) return null;
    final bytes = file.lengthSync();
    if (bytes < 1024) return '${bytes}B';
    if (bytes < 1024 * 1024) return '${(bytes / 1024).toStringAsFixed(1)}KB';
    return '${(bytes / 1024 / 1024).toStringAsFixed(1)}MB';
  }
}

// ─── Sub-widgets ──────────────────────────────────────────────────────────────

class _PermissionRequestView extends StatelessWidget {
  final VoidCallback onRequest;
  const _PermissionRequestView({required this.onRequest});

  @override
  Widget build(BuildContext context) {
    final cs = Theme.of(context).colorScheme;
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(32),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Icon(Icons.photo_library_outlined, size: 72, color: cs.primary),
            const SizedBox(height: 16),
            const Text('フォトライブラリ',
                style: TextStyle(fontSize: 22, fontWeight: FontWeight.bold)),
            const SizedBox(height: 8),
            const Text(
              'スマートフォン内の画像を管理するために\nフォトライブラリへのアクセスが必要です。',
              textAlign: TextAlign.center,
              style: TextStyle(fontSize: 14),
            ),
            const SizedBox(height: 24),
            FilledButton.icon(
              onPressed: onRequest,
              icon: const Icon(Icons.lock_open),
              label: const Text('アクセスを許可'),
            ),
          ],
        ),
      ),
    );
  }
}

class _PermissionDeniedView extends StatelessWidget {
  final VoidCallback onRequest;
  const _PermissionDeniedView({required this.onRequest});

  @override
  Widget build(BuildContext context) {
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(32),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            const Icon(Icons.no_photography_outlined, size: 72, color: Colors.grey),
            const SizedBox(height: 16),
            const Text('アクセスが拒否されました',
                style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold)),
            const SizedBox(height: 8),
            const Text('設定アプリから権限を許可してください。'),
            const SizedBox(height: 24),
            OutlinedButton.icon(
              onPressed: () => PhotoManager.openSetting(),
              icon: const Icon(Icons.settings),
              label: const Text('設定を開く'),
            ),
          ],
        ),
      ),
    );
  }
}

class _DuplicateBanner extends StatelessWidget {
  final int count;
  final VoidCallback onTap;
  const _DuplicateBanner({required this.count, required this.onTap});

  @override
  Widget build(BuildContext context) {
    final cs = Theme.of(context).colorScheme;
    return GestureDetector(
      onTap: onTap,
      child: Container(
        margin: const EdgeInsets.symmetric(horizontal: 12, vertical: 4),
        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
        decoration: BoxDecoration(
          color: cs.tertiaryContainer,
          borderRadius: BorderRadius.circular(8),
        ),
        child: Row(
          children: [
            Icon(Icons.warning_amber_rounded, size: 16, color: cs.onTertiaryContainer),
            const SizedBox(width: 8),
            Expanded(
              child: Text(
                '重複候補が${count}組見つかりました',
                style: TextStyle(fontSize: 12, color: cs.onTertiaryContainer),
              ),
            ),
            Icon(Icons.chevron_right, size: 16, color: cs.onTertiaryContainer),
          ],
        ),
      ),
    );
  }
}

class _EmptyView extends StatelessWidget {
  final bool hasFilter;
  const _EmptyView({required this.hasFilter});

  @override
  Widget build(BuildContext context) {
    return Center(
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          const Icon(Icons.photo_outlined, size: 64, color: Colors.grey),
          const SizedBox(height: 12),
          Text(
            hasFilter ? '条件に一致する画像がありません' : '画像がありません',
            style: const TextStyle(color: Colors.grey),
          ),
        ],
      ),
    );
  }
}
