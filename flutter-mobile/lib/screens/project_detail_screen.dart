import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:photo_manager/photo_manager.dart';
import 'package:provider/provider.dart';
import 'package:url_launcher/url_launcher.dart';
import 'package:image_picker/image_picker.dart';
import 'package:intl/intl.dart';

import '../models/models.dart';
import '../providers/library_provider.dart';
import '../providers/project_provider.dart';
import '../theme.dart';
import '../widgets/photo_grid.dart';

class ProjectDetailScreen extends StatefulWidget {
  final String projectId;
  const ProjectDetailScreen({super.key, required this.projectId});

  @override
  State<ProjectDetailScreen> createState() => _ProjectDetailScreenState();
}

class _ProjectDetailScreenState extends State<ProjectDetailScreen> {
  late TextEditingController _nameCtrl;
  late TextEditingController _descCtrl;
  late TextEditingController _sunoUrlCtrl;
  late TextEditingController _songTitleCtrl;
  late TextEditingController _lyricsCtrl;
  late TextEditingController _songNoteCtrl;
  bool _lyricsExpanded = false;
  bool _addingStats = false;
  final _playsCtrl = TextEditingController();
  final _likesCtrl = TextEditingController();
  final _commentsCtrl = TextEditingController();

  @override
  void initState() {
    super.initState();
    final project = context.read<ProjectProvider>().getById(widget.projectId);
    _nameCtrl = TextEditingController(text: project?.name ?? '');
    _descCtrl = TextEditingController(text: project?.description ?? '');
    _sunoUrlCtrl = TextEditingController(text: project?.sunoUrl ?? '');
    _songTitleCtrl = TextEditingController(text: project?.sunoSongTitle ?? '');
    _lyricsCtrl = TextEditingController(text: project?.lyrics ?? '');
    _songNoteCtrl = TextEditingController(text: project?.finishedSongNote ?? '');
  }

  @override
  void dispose() {
    _nameCtrl.dispose();
    _descCtrl.dispose();
    _sunoUrlCtrl.dispose();
    _songTitleCtrl.dispose();
    _lyricsCtrl.dispose();
    _songNoteCtrl.dispose();
    _playsCtrl.dispose();
    _likesCtrl.dispose();
    _commentsCtrl.dispose();
    super.dispose();
  }

  Future<void> _save(ProjectProvider pp) async {
    await pp.updateProject(
      widget.projectId,
      name: _nameCtrl.text.trim(),
      description: _descCtrl.text.trim(),
      sunoUrl: _sunoUrlCtrl.text.trim(),
      sunoSongTitle: _songTitleCtrl.text.trim(),
      lyrics: _lyricsCtrl.text,
      finishedSongNote: _songNoteCtrl.text.trim(),
    );
  }

  @override
  Widget build(BuildContext context) {
    final pp = context.watch<ProjectProvider>();
    final library = context.watch<LibraryProvider>();
    final project = pp.getById(widget.projectId);

    if (project == null) {
      return Scaffold(
        appBar: AppBar(title: const Text('プロジェクト')),
        body: const Center(child: Text('プロジェクトが見つかりません')),
      );
    }

    final cs = Theme.of(context).colorScheme;
    final statusColor = AppTheme.statusColor(project.status);
    final stat = project.latestStat;

    return Scaffold(
      appBar: AppBar(
        title: Text(project.name, style: const TextStyle(fontWeight: FontWeight.bold)),
        actions: [
          IconButton(
            icon: const Icon(Icons.check),
            tooltip: '保存',
            onPressed: () {
              _save(pp);
              ScaffoldMessenger.of(context).showSnackBar(
                const SnackBar(content: Text('保存しました')),
              );
            },
          ),
        ],
      ),
      body: ListView(
        padding: const EdgeInsets.all(0),
        children: [
          // ─── カバー & ステータス ──────────────────────────────────────
          _CoverSection(project: project, pp: pp, library: library),

          // ─── ステータス選択 ──────────────────────────────────────────
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
            child: Row(
              children: [
                const Text('ステータス', style: TextStyle(fontWeight: FontWeight.w600)),
                const Spacer(),
                _StatusChips(
                  current: project.status,
                  onChanged: (s) => pp.updateProject(widget.projectId, status: s),
                ),
              ],
            ),
          ),

          // ─── 基本情報 ────────────────────────────────────────────────
          _Section(
            title: '基本情報',
            child: Column(
              children: [
                _Field(controller: _nameCtrl, label: 'プロジェクト名'),
                const SizedBox(height: 10),
                _Field(controller: _descCtrl, label: '説明', maxLines: 3),
              ],
            ),
          ),

          // ─── Suno情報 ────────────────────────────────────────────────
          _Section(
            title: 'Suno情報',
            child: Column(
              children: [
                _Field(controller: _songTitleCtrl, label: '曲タイトル'),
                const SizedBox(height: 10),
                Row(
                  children: [
                    Expanded(
                      child: _Field(controller: _sunoUrlCtrl, label: 'Suno URL'),
                    ),
                    const SizedBox(width: 8),
                    IconButton.filledTonal(
                      onPressed: _sunoUrlCtrl.text.isEmpty
                          ? null
                          : () => launchUrl(Uri.parse(_sunoUrlCtrl.text),
                              mode: LaunchMode.externalApplication),
                      icon: const Icon(Icons.open_in_new, size: 18),
                    ),
                  ],
                ),
                const SizedBox(height: 10),
                _Field(
                  controller: _songNoteCtrl,
                  label: '完成曲メモ（SunoのURL・備考など）',
                  maxLines: 2,
                ),
              ],
            ),
          ),

          // ─── 歌詞 ────────────────────────────────────────────────────
          Card(
            margin: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
            child: ExpansionTile(
              title: const Text('歌詞', style: TextStyle(fontWeight: FontWeight.w600)),
              initiallyExpanded: _lyricsExpanded,
              onExpansionChanged: (v) => setState(() => _lyricsExpanded = v),
              children: [
                Padding(
                  padding: const EdgeInsets.fromLTRB(16, 0, 16, 16),
                  child: TextField(
                    controller: _lyricsCtrl,
                    maxLines: 12,
                    decoration: const InputDecoration(hintText: '歌詞を入力...'),
                  ),
                ),
              ],
            ),
          ),

          // ─── 日程 ────────────────────────────────────────────────────
          _Section(
            title: '日程',
            child: Row(
              children: [
                Expanded(
                  child: _DateField(
                    label: '制作日',
                    value: project.productionDate,
                    onChanged: (d) => pp.updateProject(widget.projectId, productionDate: d),
                  ),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: _DateField(
                    label: '公開日',
                    value: project.publishDate,
                    onChanged: (d) => pp.updateProject(widget.projectId, publishDate: d),
                  ),
                ),
              ],
            ),
          ),

          // ─── Suno統計 ────────────────────────────────────────────────
          _Section(
            title: 'Suno統計',
            trailing: TextButton.icon(
              onPressed: () => setState(() => _addingStats = !_addingStats),
              icon: Icon(_addingStats ? Icons.close : Icons.add, size: 14),
              label: Text(_addingStats ? 'キャンセル' : '記録'),
              style: TextButton.styleFrom(
                  padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4)),
            ),
            child: Column(
              children: [
                if (stat != null)
                  Row(
                    children: [
                      _StatDisplay(label: '再生数', value: stat.plays, icon: Icons.play_circle, color: cs.primary),
                      _StatDisplay(label: 'いいね', value: stat.likes, icon: Icons.favorite, color: Colors.red),
                      _StatDisplay(label: 'コメント', value: stat.comments, icon: Icons.comment, color: cs.secondary),
                    ],
                  ),
                if (project.stats.length > 1) _SparklineChart(stats: project.stats),
                if (_addingStats)
                  _StatsInputRow(
                    playsCtrl: _playsCtrl,
                    likesCtrl: _likesCtrl,
                    commentsCtrl: _commentsCtrl,
                    onSave: () {
                      pp.addStatRecord(
                        widget.projectId,
                        int.tryParse(_playsCtrl.text) ?? 0,
                        int.tryParse(_likesCtrl.text) ?? 0,
                        int.tryParse(_commentsCtrl.text) ?? 0,
                      );
                      _playsCtrl.clear();
                      _likesCtrl.clear();
                      _commentsCtrl.clear();
                      setState(() => _addingStats = false);
                    },
                  ),
                if (stat == null && !_addingStats)
                  const Padding(
                    padding: EdgeInsets.symmetric(vertical: 8),
                    child: Text('統計データがありません。「記録」ボタンで追加してください。',
                        style: TextStyle(color: Colors.grey, fontSize: 12)),
                  ),
              ],
            ),
          ),

          // ─── Hook動画 ────────────────────────────────────────────────
          _Section(
            title: 'Hook動画',
            child: project.hookVideoPath != null
                ? Row(
                    children: [
                      Expanded(
                        child: Text(
                          project.hookVideoPath!,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: const TextStyle(fontSize: 12, color: Colors.grey),
                        ),
                      ),
                      TextButton(
                        onPressed: () => pp.updateProject(widget.projectId, hookVideoPath: ''),
                        child: const Text('削除'),
                      ),
                    ],
                  )
                : OutlinedButton.icon(
                    onPressed: () async {
                      final picker = ImagePicker();
                      final video = await picker.pickVideo(source: ImageSource.gallery);
                      if (video != null) {
                        pp.updateProject(widget.projectId, hookVideoPath: video.path);
                      }
                    },
                    icon: const Icon(Icons.videocam_outlined, size: 16),
                    label: const Text('動画を選択'),
                  ),
          ),

          // ─── ジャケット画像 ──────────────────────────────────────────
          _Section(
            title: 'ジャケット画像 (${project.assetIds.length}枚)',
            trailing: TextButton.icon(
              onPressed: () => _showAddPhotosSheet(context, pp, library, project),
              icon: const Icon(Icons.add_photo_alternate_outlined, size: 14),
              label: const Text('追加'),
              style: TextButton.styleFrom(
                  padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4)),
            ),
            child: project.assetIds.isEmpty
                ? GestureDetector(
                    onTap: () => _showAddPhotosSheet(context, pp, library, project),
                    child: Container(
                      height: 80,
                      decoration: BoxDecoration(
                        color: cs.surfaceContainerHighest,
                        borderRadius: BorderRadius.circular(10),
                        border: Border.all(color: cs.outlineVariant, style: BorderStyle.solid),
                      ),
                      child: Center(
                        child: Column(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            Icon(Icons.add_photo_alternate_outlined, color: cs.primary),
                            const SizedBox(height: 4),
                            const Text('タップして画像を追加', style: TextStyle(fontSize: 12, color: Colors.grey)),
                          ],
                        ),
                      ),
                    ),
                  )
                : SizedBox(
                    height: 120,
                    child: ListView.builder(
                      scrollDirection: Axis.horizontal,
                      itemCount: project.assetIds.length,
                      itemBuilder: (_, i) {
                        final id = project.assetIds[i];
                        final asset = library.getAssetById(id);
                        return Padding(
                          padding: const EdgeInsets.only(right: 8),
                          child: Stack(
                            children: [
                              ClipRRect(
                                borderRadius: BorderRadius.circular(8),
                                child: asset != null
                                    ? AssetEntityImage(
                                        asset,
                                        isOriginal: false,
                                        thumbnailSize: const ThumbnailSize.square(240),
                                        width: 100,
                                        height: 120,
                                        fit: BoxFit.cover,
                                      )
                                    : Container(
                                        width: 100,
                                        height: 120,
                                        color: cs.surfaceContainerHighest,
                                      ),
                              ),
                              if (project.coverAssetId == id)
                                Positioned(
                                  top: 4,
                                  left: 4,
                                  child: Container(
                                    padding: const EdgeInsets.symmetric(horizontal: 4, vertical: 2),
                                    decoration: BoxDecoration(
                                      color: cs.primary,
                                      borderRadius: BorderRadius.circular(4),
                                    ),
                                    child: const Text('カバー',
                                        style: TextStyle(color: Colors.white, fontSize: 9)),
                                  ),
                                ),
                              Positioned(
                                top: 4,
                                right: 4,
                                child: GestureDetector(
                                  onTap: () => pp.removeAssetFromProject(widget.projectId, id),
                                  child: Container(
                                    width: 20,
                                    height: 20,
                                    decoration: const BoxDecoration(
                                      color: Colors.black54,
                                      shape: BoxShape.circle,
                                    ),
                                    child: const Icon(Icons.close, color: Colors.white, size: 12),
                                  ),
                                ),
                              ),
                            ],
                          ),
                        );
                      },
                    ),
                  ),
          ),

          const SizedBox(height: 40),
        ],
      ),
    );
  }

  void _showAddPhotosSheet(
    BuildContext context,
    ProjectProvider pp,
    LibraryProvider library,
    Project project,
  ) {
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      builder: (ctx) {
        return DraggableScrollableSheet(
          expand: false,
          initialChildSize: 0.7,
          maxChildSize: 0.95,
          builder: (_, ctrl) {
            return Column(
              children: [
                const Padding(
                  padding: EdgeInsets.all(16),
                  child: Text('画像を選択', style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold)),
                ),
                Expanded(
                  child: PhotoGrid(
                    assets: library.filteredAssets,
                    selectedIds: {for (final id in project.assetIds) id},
                    selectionMode: true,
                    onTap: (asset) {
                      if (project.assetIds.contains(asset.id)) {
                        pp.removeAssetFromProject(project.id, asset.id);
                      } else {
                        pp.addAssetToProject(project.id, asset.id);
                      }
                    },
                    onLongPress: (_) {},
                  ),
                ),
                SafeArea(
                  child: Padding(
                    padding: const EdgeInsets.all(16),
                    child: FilledButton(
                      onPressed: () => Navigator.pop(ctx),
                      child: const Text('完了'),
                    ),
                  ),
                ),
              ],
            );
          },
        );
      },
    );
  }
}

// ─── Sub-widgets ──────────────────────────────────────────────────────────────

class _CoverSection extends StatelessWidget {
  final Project project;
  final ProjectProvider pp;
  final LibraryProvider library;

  const _CoverSection({
    required this.project,
    required this.pp,
    required this.library,
  });

  @override
  Widget build(BuildContext context) {
    final cs = Theme.of(context).colorScheme;
    final coverAsset = project.coverAssetId != null
        ? library.getAssetById(project.coverAssetId!)
        : null;

    return Container(
      height: 180,
      width: double.infinity,
      decoration: BoxDecoration(
        gradient: LinearGradient(
          colors: [cs.primaryContainer, cs.secondaryContainer],
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
        ),
      ),
      child: coverAsset != null
          ? AssetEntityImage(
              coverAsset,
              isOriginal: false,
              thumbnailSize: const ThumbnailSize(800, 360),
              fit: BoxFit.cover,
            )
          : Center(
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Icon(Icons.music_note, size: 48, color: cs.primary),
                  const SizedBox(height: 4),
                  Text(project.name,
                      style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 18)),
                ],
              ),
            ),
    );
  }
}

class _StatusChips extends StatelessWidget {
  final String current;
  final ValueChanged<String> onChanged;
  const _StatusChips({required this.current, required this.onChanged});

  @override
  Widget build(BuildContext context) {
    const statuses = ['drafting', 'published', 'completed'];
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: statuses.map((s) {
        final color = AppTheme.statusColor(s);
        final selected = current == s;
        return Padding(
          padding: const EdgeInsets.only(left: 4),
          child: ChoiceChip(
            label: Text(AppTheme.statusLabel(s), style: const TextStyle(fontSize: 11)),
            selected: selected,
            selectedColor: color.withOpacity(0.2),
            checkmarkColor: color,
            labelStyle: TextStyle(color: selected ? color : null),
            side: BorderSide(color: selected ? color : Theme.of(context).colorScheme.outlineVariant),
            onSelected: (_) => onChanged(s),
            padding: const EdgeInsets.symmetric(horizontal: 4),
          ),
        );
      }).toList(),
    );
  }
}

class _Section extends StatelessWidget {
  final String title;
  final Widget child;
  final Widget? trailing;
  const _Section({required this.title, required this.child, this.trailing});

  @override
  Widget build(BuildContext context) {
    return Card(
      margin: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                Text(title, style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 13)),
                const Spacer(),
                if (trailing != null) trailing!,
              ],
            ),
            const SizedBox(height: 12),
            child,
          ],
        ),
      ),
    );
  }
}

class _Field extends StatelessWidget {
  final TextEditingController controller;
  final String label;
  final int maxLines;
  const _Field({required this.controller, required this.label, this.maxLines = 1});

  @override
  Widget build(BuildContext context) {
    return TextField(
      controller: controller,
      maxLines: maxLines,
      decoration: InputDecoration(labelText: label),
    );
  }
}

class _DateField extends StatelessWidget {
  final String label;
  final DateTime? value;
  final ValueChanged<DateTime> onChanged;
  const _DateField({required this.label, required this.value, required this.onChanged});

  @override
  Widget build(BuildContext context) {
    final cs = Theme.of(context).colorScheme;
    final formatted = value != null
        ? DateFormat('yyyy/MM/dd').format(value!)
        : null;

    return GestureDetector(
      onTap: () async {
        final picked = await showDatePicker(
          context: context,
          initialDate: value ?? DateTime.now(),
          firstDate: DateTime(2020),
          lastDate: DateTime(2030),
          locale: const Locale('ja'),
        );
        if (picked != null) onChanged(picked);
      },
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 12),
        decoration: BoxDecoration(
          color: cs.surfaceContainerHighest,
          borderRadius: BorderRadius.circular(12),
        ),
        child: Row(
          children: [
            Icon(Icons.calendar_today, size: 14, color: cs.primary),
            const SizedBox(width: 8),
            Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(label, style: const TextStyle(fontSize: 10, color: Colors.grey)),
                Text(
                  formatted ?? '未設定',
                  style: TextStyle(
                    fontWeight: FontWeight.w600,
                    fontSize: 13,
                    color: formatted != null ? cs.onSurface : Colors.grey,
                  ),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}

class _StatDisplay extends StatelessWidget {
  final String label;
  final int value;
  final IconData icon;
  final Color color;
  const _StatDisplay({required this.label, required this.value, required this.icon, required this.color});

  @override
  Widget build(BuildContext context) {
    return Expanded(
      child: Column(
        children: [
          Icon(icon, color: color, size: 20),
          const SizedBox(height: 2),
          Text(
            _format(value),
            style: TextStyle(fontSize: 20, fontWeight: FontWeight.bold, color: color),
          ),
          Text(label, style: const TextStyle(fontSize: 10, color: Colors.grey)),
        ],
      ),
    );
  }

  String _format(int v) {
    if (v >= 1000000) return '${(v / 1000000).toStringAsFixed(1)}M';
    if (v >= 1000) return '${(v / 1000).toStringAsFixed(1)}K';
    return v.toString();
  }
}

class _SparklineChart extends StatelessWidget {
  final List<StatRecord> stats;
  const _SparklineChart({required this.stats});

  @override
  Widget build(BuildContext context) {
    final cs = Theme.of(context).colorScheme;
    final recent = stats.length > 8 ? stats.sublist(stats.length - 8) : stats;
    if (recent.isEmpty) return const SizedBox.shrink();

    final maxPlays = recent.map((s) => s.plays).reduce((a, b) => a > b ? a : b);
    if (maxPlays == 0) return const SizedBox.shrink();

    return Padding(
      padding: const EdgeInsets.only(top: 12),
      child: SizedBox(
        height: 60,
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.end,
          children: recent.map((s) {
            final height = (s.plays / maxPlays * 50).clamp(4.0, 50.0);
            return Expanded(
              child: Padding(
                padding: const EdgeInsets.symmetric(horizontal: 2),
                child: Column(
                  mainAxisAlignment: MainAxisAlignment.end,
                  children: [
                    Container(
                      height: height,
                      decoration: BoxDecoration(
                        color: cs.primary.withOpacity(0.7),
                        borderRadius: BorderRadius.circular(3),
                      ),
                    ),
                    const SizedBox(height: 2),
                    Text(
                      '${s.date.month}/${s.date.day}',
                      style: const TextStyle(fontSize: 8, color: Colors.grey),
                    ),
                  ],
                ),
              ),
            );
          }).toList(),
        ),
      ),
    );
  }
}

class _StatsInputRow extends StatelessWidget {
  final TextEditingController playsCtrl;
  final TextEditingController likesCtrl;
  final TextEditingController commentsCtrl;
  final VoidCallback onSave;

  const _StatsInputRow({
    required this.playsCtrl,
    required this.likesCtrl,
    required this.commentsCtrl,
    required this.onSave,
  });

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(top: 12),
      child: Column(
        children: [
          Row(
            children: [
              Expanded(
                child: TextField(
                  controller: playsCtrl,
                  keyboardType: TextInputType.number,
                  decoration: const InputDecoration(labelText: '再生数', prefixIcon: Icon(Icons.play_circle_outline, size: 16)),
                ),
              ),
              const SizedBox(width: 8),
              Expanded(
                child: TextField(
                  controller: likesCtrl,
                  keyboardType: TextInputType.number,
                  decoration: const InputDecoration(labelText: 'いいね', prefixIcon: Icon(Icons.favorite_outline, size: 16)),
                ),
              ),
              const SizedBox(width: 8),
              Expanded(
                child: TextField(
                  controller: commentsCtrl,
                  keyboardType: TextInputType.number,
                  decoration: const InputDecoration(labelText: 'コメ', prefixIcon: Icon(Icons.comment_outlined, size: 16)),
                ),
              ),
            ],
          ),
          const SizedBox(height: 10),
          SizedBox(
            width: double.infinity,
            child: FilledButton(onPressed: onSave, child: const Text('記録する')),
          ),
        ],
      ),
    );
  }
}
