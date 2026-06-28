import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../providers/library_provider.dart';
import '../providers/project_provider.dart';
import '../providers/settings_provider.dart';
import '../theme.dart';

class SettingsScreen extends StatelessWidget {
  const SettingsScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final settings = context.watch<SettingsProvider>();
    final library = context.watch<LibraryProvider>();
    final pp = context.watch<ProjectProvider>();
    final cs = Theme.of(context).colorScheme;

    return Scaffold(
      appBar: AppBar(title: const Text('設定')),
      body: ListView(
        children: [
          // ─── テーマ ──────────────────────────────────────────────────
          _SectionHeader('テーマ'),
          Card(
            margin: const EdgeInsets.symmetric(horizontal: 12, vertical: 4),
            child: Column(
              children: [
                _ThemeRadio(
                  label: 'ダーク',
                  icon: Icons.dark_mode,
                  value: ThemeMode.dark,
                  groupValue: settings.themeMode,
                  onChanged: settings.setThemeMode,
                ),
                const Divider(height: 1),
                _ThemeRadio(
                  label: 'ライト',
                  icon: Icons.light_mode,
                  value: ThemeMode.light,
                  groupValue: settings.themeMode,
                  onChanged: settings.setThemeMode,
                ),
                const Divider(height: 1),
                _ThemeRadio(
                  label: 'システム設定に従う',
                  icon: Icons.brightness_auto,
                  value: ThemeMode.system,
                  groupValue: settings.themeMode,
                  onChanged: settings.setThemeMode,
                ),
              ],
            ),
          ),

          // ─── 統計 ────────────────────────────────────────────────────
          const _SectionHeader('統計'),
          Card(
            margin: const EdgeInsets.symmetric(horizontal: 12, vertical: 4),
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Row(
                children: [
                  _StatCard(
                    icon: Icons.photo,
                    label: '画像',
                    value: library.allAssets.length.toString(),
                    color: cs.primary,
                  ),
                  const SizedBox(width: 10),
                  _StatCard(
                    icon: Icons.favorite,
                    label: 'お気に入り',
                    value: library.allAssets
                        .where((a) => library.isFavorite(a.id))
                        .length
                        .toString(),
                    color: Colors.red,
                  ),
                  const SizedBox(width: 10),
                  _StatCard(
                    icon: Icons.folder,
                    label: 'プロジェクト',
                    value: pp.projects.length.toString(),
                    color: cs.secondary,
                  ),
                  const SizedBox(width: 10),
                  _StatCard(
                    icon: Icons.label,
                    label: 'タグ',
                    value: library.allTags.length.toString(),
                    color: Colors.orange,
                  ),
                ],
              ),
            ),
          ),

          // ─── タグ管理 ─────────────────────────────────────────────────
          const _SectionHeader('タグ管理'),
          Card(
            margin: const EdgeInsets.symmetric(horizontal: 12, vertical: 4),
            child: library.allTags.isEmpty
                ? const Padding(
                    padding: EdgeInsets.all(16),
                    child: Text('タグがありません', style: TextStyle(color: Colors.grey)),
                  )
                : Column(
                    children: library.allTags
                        .map((tag) => ListTile(
                              leading: const Icon(Icons.label_outline, size: 20),
                              title: Text(tag),
                              trailing: IconButton(
                                icon: const Icon(Icons.delete_outline, size: 18),
                                onPressed: () => _confirmDeleteTag(context, library, tag),
                              ),
                            ))
                        .toList(),
                  ),
          ),

          // ─── 重複検出 ──────────────────────────────────────────────────
          const _SectionHeader('メンテナンス'),
          Card(
            margin: const EdgeInsets.symmetric(horizontal: 12, vertical: 4),
            child: Column(
              children: [
                ListTile(
                  leading: const Icon(Icons.copy_all_outlined),
                  title: const Text('重複画像を検出'),
                  subtitle: library.duplicateGroups.isNotEmpty
                      ? Text(
                          '${library.duplicateGroups.length}組の重複候補',
                          style: TextStyle(color: cs.error),
                        )
                      : null,
                  trailing: const Icon(Icons.chevron_right),
                  onTap: () async {
                    await library.detectDuplicates();
                    if (context.mounted) {
                      ScaffoldMessenger.of(context).showSnackBar(
                        SnackBar(
                          content: Text(
                            library.duplicateGroups.isEmpty
                                ? '重複画像はありませんでした'
                                : '${library.duplicateGroups.length}組の重複候補が見つかりました',
                          ),
                        ),
                      );
                    }
                  },
                ),
                const Divider(height: 1),
                ListTile(
                  leading: const Icon(Icons.refresh),
                  title: const Text('ライブラリを再読み込み'),
                  onTap: () => library.loadAssets(),
                ),
              ],
            ),
          ),

          // ─── アプリについて ───────────────────────────────────────────
          const _SectionHeader('アプリについて'),
          Card(
            margin: const EdgeInsets.symmetric(horizontal: 12, vertical: 4),
            child: Column(
              children: [
                ListTile(
                  leading: Container(
                    width: 36,
                    height: 36,
                    decoration: BoxDecoration(
                      gradient: LinearGradient(
                        colors: [cs.primary, cs.secondary],
                      ),
                      borderRadius: BorderRadius.circular(8),
                    ),
                    child: const Icon(Icons.music_note, color: Colors.white, size: 20),
                  ),
                  title: const Text('SunoCraft', style: TextStyle(fontWeight: FontWeight.bold)),
                  subtitle: const Text('バージョン 1.0.0'),
                ),
                const Divider(height: 1),
                const ListTile(
                  leading: Icon(Icons.info_outline),
                  title: Text('Suno用画像整理・制作管理アプリ'),
                  subtitle: Text('音楽制作と画像管理をスマートに'),
                ),
              ],
            ),
          ),

          const SizedBox(height: 32),
        ],
      ),
    );
  }

  void _confirmDeleteTag(
      BuildContext context, LibraryProvider library, String tag) {
    showDialog(
      context: context,
      builder: (ctx) => AlertDialog(
        title: Text('「$tag」を削除'),
        content: const Text('このタグをすべての画像から削除しますか？'),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('キャンセル')),
          FilledButton(
            style: FilledButton.styleFrom(
                backgroundColor: Theme.of(context).colorScheme.error),
            onPressed: () {
              library.removeGlobalTag(tag);
              Navigator.pop(ctx);
            },
            child: const Text('削除'),
          ),
        ],
      ),
    );
  }
}

class _SectionHeader extends StatelessWidget {
  final String title;
  const _SectionHeader(this.title);

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.fromLTRB(16, 20, 16, 6),
      child: Text(
        title,
        style: TextStyle(
          fontSize: 11,
          fontWeight: FontWeight.w600,
          letterSpacing: 0.8,
          color: Theme.of(context).colorScheme.primary,
        ),
      ),
    );
  }
}

class _ThemeRadio extends StatelessWidget {
  final String label;
  final IconData icon;
  final ThemeMode value;
  final ThemeMode groupValue;
  final ValueChanged<ThemeMode> onChanged;

  const _ThemeRadio({
    required this.label,
    required this.icon,
    required this.value,
    required this.groupValue,
    required this.onChanged,
  });

  @override
  Widget build(BuildContext context) {
    return RadioListTile<ThemeMode>(
      value: value,
      groupValue: groupValue,
      onChanged: (v) => onChanged(v!),
      secondary: Icon(icon),
      title: Text(label),
    );
  }
}

class _StatCard extends StatelessWidget {
  final IconData icon;
  final String label;
  final String value;
  final Color color;

  const _StatCard({
    required this.icon,
    required this.label,
    required this.value,
    required this.color,
  });

  @override
  Widget build(BuildContext context) {
    return Expanded(
      child: Container(
        padding: const EdgeInsets.symmetric(vertical: 12, horizontal: 8),
        decoration: BoxDecoration(
          color: color.withOpacity(0.1),
          borderRadius: BorderRadius.circular(10),
        ),
        child: Column(
          children: [
            Icon(icon, color: color, size: 20),
            const SizedBox(height: 4),
            Text(
              value,
              style: TextStyle(
                fontSize: 18,
                fontWeight: FontWeight.bold,
                color: color,
              ),
            ),
            Text(label, style: const TextStyle(fontSize: 10, color: Colors.grey)),
          ],
        ),
      ),
    );
  }
}
