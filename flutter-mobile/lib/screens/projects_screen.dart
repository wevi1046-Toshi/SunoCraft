import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../models/models.dart';
import '../providers/project_provider.dart';
import '../theme.dart';
import '../widgets/project_card.dart';
import 'project_detail_screen.dart';

class ProjectsScreen extends StatefulWidget {
  const ProjectsScreen({super.key});

  @override
  State<ProjectsScreen> createState() => _ProjectsScreenState();
}

class _ProjectsScreenState extends State<ProjectsScreen> {
  String _statusFilter = 'all';

  static const _statusFilters = [
    ('all', 'すべて'),
    ('drafting', '制作中'),
    ('published', '公開済み'),
    ('completed', '完了'),
  ];

  @override
  Widget build(BuildContext context) {
    final pp = context.watch<ProjectProvider>();
    final projects = _statusFilter == 'all'
        ? pp.projects
        : pp.byStatus(_statusFilter);

    return Scaffold(
      appBar: AppBar(
        title: const Text('プロジェクト'),
        actions: [
          IconButton(
            icon: const Icon(Icons.add),
            onPressed: () => _showCreateDialog(context),
          ),
        ],
      ),
      body: Column(
        children: [
          _StatusFilterBar(
            current: _statusFilter,
            filters: _statusFilters,
            counts: {
              'all': pp.projects.length,
              'drafting': pp.byStatus('drafting').length,
              'published': pp.byStatus('published').length,
              'completed': pp.byStatus('completed').length,
            },
            onChanged: (v) => setState(() => _statusFilter = v),
          ),
          Expanded(
            child: projects.isEmpty
                ? _EmptyView(
                    isFiltered: _statusFilter != 'all',
                    onCreate: () => _showCreateDialog(context),
                  )
                : GridView.builder(
                    padding: const EdgeInsets.all(12),
                    gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
                      crossAxisCount: 2,
                      childAspectRatio: 0.78,
                      crossAxisSpacing: 12,
                      mainAxisSpacing: 12,
                    ),
                    itemCount: projects.length,
                    itemBuilder: (_, i) {
                      return ProjectCard(
                        project: projects[i],
                        onTap: () => Navigator.of(context).push(
                          MaterialPageRoute(
                            builder: (_) => ProjectDetailScreen(
                              projectId: projects[i].id,
                            ),
                          ),
                        ),
                        onLongPress: () => _confirmDelete(context, projects[i]),
                      );
                    },
                  ),
          ),
        ],
      ),
      floatingActionButton: FloatingActionButton(
        onPressed: () => _showCreateDialog(context),
        child: const Icon(Icons.add),
      ),
    );
  }

  void _showCreateDialog(BuildContext context) {
    final nameCtrl = TextEditingController();
    final sunoCtrl = TextEditingController();
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      builder: (ctx) {
        return Padding(
          padding: EdgeInsets.fromLTRB(
            20, 20, 20, MediaQuery.of(ctx).viewInsets.bottom + 20,
          ),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const Text('新しいプロジェクト',
                  style: TextStyle(fontSize: 20, fontWeight: FontWeight.bold)),
              const SizedBox(height: 16),
              TextField(
                controller: nameCtrl,
                decoration: const InputDecoration(labelText: 'プロジェクト名'),
                autofocus: true,
              ),
              const SizedBox(height: 12),
              TextField(
                controller: sunoCtrl,
                decoration: const InputDecoration(
                  labelText: 'Suno曲タイトル（任意）',
                ),
              ),
              const SizedBox(height: 20),
              Row(
                children: [
                  Expanded(
                    child: OutlinedButton(
                      onPressed: () => Navigator.pop(ctx),
                      child: const Text('キャンセル'),
                    ),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: FilledButton(
                      onPressed: () async {
                        if (nameCtrl.text.trim().isEmpty) return;
                        final pp = context.read<ProjectProvider>();
                        final p = await pp.createProject(nameCtrl.text.trim());
                        if (sunoCtrl.text.trim().isNotEmpty) {
                          await pp.updateProject(p.id,
                              sunoSongTitle: sunoCtrl.text.trim());
                        }
                        if (ctx.mounted) Navigator.pop(ctx);
                      },
                      child: const Text('作成'),
                    ),
                  ),
                ],
              ),
            ],
          ),
        );
      },
    );
  }

  void _confirmDelete(BuildContext context, Project project) {
    showDialog(
      context: context,
      builder: (ctx) => AlertDialog(
        title: Text('「${project.name}」を削除'),
        content: const Text('このプロジェクトを削除しますか？（画像は削除されません）'),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('キャンセル')),
          FilledButton(
            style: FilledButton.styleFrom(
                backgroundColor: Theme.of(context).colorScheme.error),
            onPressed: () {
              context.read<ProjectProvider>().deleteProject(project.id);
              Navigator.pop(ctx);
            },
            child: const Text('削除'),
          ),
        ],
      ),
    );
  }
}

class _StatusFilterBar extends StatelessWidget {
  final String current;
  final List<(String, String)> filters;
  final Map<String, int> counts;
  final ValueChanged<String> onChanged;

  const _StatusFilterBar({
    required this.current,
    required this.filters,
    required this.counts,
    required this.onChanged,
  });

  @override
  Widget build(BuildContext context) {
    final cs = Theme.of(context).colorScheme;
    return SingleChildScrollView(
      scrollDirection: Axis.horizontal,
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
      child: Row(
        children: filters.map((f) {
          final (key, label) = f;
          final isActive = current == key;
          final color = key == 'all'
              ? cs.primary
              : AppTheme.statusColor(key);
          return Padding(
            padding: const EdgeInsets.only(right: 8),
            child: FilterChip(
              label: Text('$label  ${counts[key] ?? 0}'),
              selected: isActive,
              selectedColor: color.withOpacity(0.2),
              checkmarkColor: color,
              labelStyle: TextStyle(
                color: isActive ? color : cs.onSurfaceVariant,
                fontSize: 12,
              ),
              side: BorderSide(color: isActive ? color : cs.outlineVariant),
              onSelected: (_) => onChanged(key),
            ),
          );
        }).toList(),
      ),
    );
  }
}

class _EmptyView extends StatelessWidget {
  final bool isFiltered;
  final VoidCallback onCreate;
  const _EmptyView({required this.isFiltered, required this.onCreate});

  @override
  Widget build(BuildContext context) {
    final cs = Theme.of(context).colorScheme;
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(32),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Icon(Icons.music_note, size: 72, color: cs.primary.withOpacity(0.4)),
            const SizedBox(height: 16),
            Text(
              isFiltered ? 'このステータスのプロジェクトなし' : 'プロジェクトなし',
              style: const TextStyle(fontSize: 18, fontWeight: FontWeight.bold),
            ),
            const SizedBox(height: 8),
            Text(
              isFiltered
                  ? '別のステータスを選択してください'
                  : 'Sunoの楽曲ごとにプロジェクトを作成し、\nジャケット・歌詞・フック動画を管理できます',
              textAlign: TextAlign.center,
              style: TextStyle(color: cs.onSurfaceVariant, fontSize: 14),
            ),
            if (!isFiltered) ...[
              const SizedBox(height: 24),
              FilledButton.icon(
                onPressed: onCreate,
                icon: const Icon(Icons.add),
                label: const Text('プロジェクトを作成'),
              ),
            ],
          ],
        ),
      ),
    );
  }
}
