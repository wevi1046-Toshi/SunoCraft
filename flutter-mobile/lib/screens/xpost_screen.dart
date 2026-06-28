import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:provider/provider.dart';
import 'package:share_plus/share_plus.dart';
import 'package:url_launcher/url_launcher.dart';

import '../models/models.dart';
import '../providers/project_provider.dart';

class XPostScreen extends StatefulWidget {
  const XPostScreen({super.key});

  @override
  State<XPostScreen> createState() => _XPostScreenState();
}

class _XPostScreenState extends State<XPostScreen>
    with SingleTickerProviderStateMixin {
  late TabController _tabCtrl;
  final _composeCtrl = TextEditingController();
  bool _historyVisible = false;
  String? _copiedId;

  static const _charLimit = 280;

  @override
  void initState() {
    super.initState();
    _tabCtrl = TabController(length: 2, vsync: this);
  }

  @override
  void dispose() {
    _tabCtrl.dispose();
    _composeCtrl.dispose();
    super.dispose();
  }

  int get _remaining => _charLimit - _composeCtrl.text.length;

  @override
  Widget build(BuildContext context) {
    final pp = context.watch<ProjectProvider>();
    final cs = Theme.of(context).colorScheme;

    return Scaffold(
      appBar: AppBar(
        title: const Text('X 投稿'),
        actions: [
          IconButton(
            icon: const Icon(Icons.history),
            tooltip: '投稿履歴',
            onPressed: () => setState(() => _historyVisible = !_historyVisible),
          ),
          IconButton(
            icon: const Icon(Icons.add),
            tooltip: 'テンプレートを追加',
            onPressed: () => _showTemplateEditor(context, null),
          ),
        ],
        bottom: TabBar(
          controller: _tabCtrl,
          tabs: const [
            Tab(text: '投稿作成'),
            Tab(text: 'テンプレート'),
          ],
        ),
      ),
      body: TabBarView(
        controller: _tabCtrl,
        children: [
          _buildComposeTab(context, pp, cs),
          _buildTemplatesTab(context, pp, cs),
        ],
      ),
    );
  }

  Widget _buildComposeTab(BuildContext context, ProjectProvider pp, ColorScheme cs) {
    return SingleChildScrollView(
      padding: const EdgeInsets.all(16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Card(
            child: Padding(
              padding: const EdgeInsets.all(12),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.end,
                children: [
                  TextField(
                    controller: _composeCtrl,
                    maxLines: 6,
                    decoration: const InputDecoration(
                      hintText: '投稿文を入力...',
                      border: InputBorder.none,
                      filled: false,
                    ),
                    onChanged: (_) => setState(() {}),
                  ),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.end,
                    children: [
                      OutlinedButton.icon(
                        onPressed: _composeCtrl.text.isEmpty
                            ? null
                            : () async {
                                await Clipboard.setData(
                                  ClipboardData(text: _composeCtrl.text),
                                );
                                HapticFeedback.lightImpact();
                                if (context.mounted) {
                                  ScaffoldMessenger.of(context).showSnackBar(
                                    const SnackBar(content: Text('コピーしました')),
                                  );
                                }
                              },
                        icon: const Icon(Icons.copy, size: 14),
                        label: const Text('コピー'),
                      ),
                      const SizedBox(width: 8),
                      Text(
                        '$_remaining',
                        style: TextStyle(
                          color: _remaining < 0
                              ? cs.error
                              : _remaining < 30
                                  ? cs.tertiary
                                  : cs.onSurfaceVariant,
                          fontWeight: FontWeight.w600,
                        ),
                      ),
                    ],
                  ),
                ],
              ),
            ),
          ),
          const SizedBox(height: 12),
          if (_historyVisible) _buildHistory(context, pp, cs),
          const SizedBox(height: 16),
          Text('ハッシュタグ',
              style: TextStyle(
                  fontSize: 11, color: cs.onSurfaceVariant, letterSpacing: 0.8)),
          const SizedBox(height: 6),
          _HashtagBar(
            saved: pp.savedHashtags,
            onTap: (tag) {
              final text = _composeCtrl.text;
              if (!text.contains(tag)) {
                _composeCtrl.text = text.isEmpty ? tag : '$text $tag';
                setState(() {});
              }
            },
            onSave: (tag) => pp.saveHashtag(tag),
            onRemove: (tag) => pp.removeHashtag(tag),
          ),
          const SizedBox(height: 24),
          Row(
            children: [
              Expanded(
                child: OutlinedButton.icon(
                  onPressed: _composeCtrl.text.isEmpty ? null : _openXApp,
                  icon: const Icon(Icons.open_in_new, size: 16),
                  label: const Text('Xアプリで開く'),
                ),
              ),
              const SizedBox(width: 10),
              Expanded(
                child: FilledButton.icon(
                  onPressed: _composeCtrl.text.isEmpty ? null : () => _share(context, pp),
                  icon: const Icon(Icons.share, size: 16),
                  label: const Text('シェア'),
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }

  Widget _buildTemplatesTab(BuildContext context, ProjectProvider pp, ColorScheme cs) {
    if (pp.templates.isEmpty) {
      return const Center(child: Text('テンプレートがありません'));
    }
    return ListView.builder(
      padding: const EdgeInsets.all(12),
      itemCount: pp.templates.length,
      itemBuilder: (_, i) {
        final tpl = pp.templates[i];
        final isCopied = _copiedId == tpl.id;
        return Card(
          margin: const EdgeInsets.only(bottom: 10),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Padding(
                padding: const EdgeInsets.fromLTRB(14, 14, 8, 6),
                child: Row(
                  children: [
                    Expanded(
                      child: Text(tpl.name,
                          style: const TextStyle(fontWeight: FontWeight.w600)),
                    ),
                    IconButton(
                      icon: const Icon(Icons.edit_outlined, size: 18),
                      onPressed: () => _showTemplateEditor(context, tpl),
                    ),
                  ],
                ),
              ),
              Padding(
                padding: const EdgeInsets.symmetric(horizontal: 14),
                child: Text(
                  tpl.content,
                  style: TextStyle(fontSize: 13, color: cs.onSurfaceVariant),
                  maxLines: 3,
                  overflow: TextOverflow.ellipsis,
                ),
              ),
              const Divider(height: 16),
              Row(
                children: [
                  Expanded(
                    child: TextButton.icon(
                      onPressed: () async {
                        await Clipboard.setData(ClipboardData(text: tpl.content));
                        HapticFeedback.lightImpact();
                        setState(() => _copiedId = tpl.id);
                        Future.delayed(
                          const Duration(seconds: 2),
                          () => setState(() => _copiedId = null),
                        );
                      },
                      icon: Icon(
                        isCopied ? Icons.check : Icons.copy_outlined,
                        size: 16,
                        color: isCopied ? Colors.green : null,
                      ),
                      label: Text(isCopied ? 'コピー済み' : 'コピー',
                          style: TextStyle(color: isCopied ? Colors.green : null)),
                    ),
                  ),
                  Container(width: 1, height: 24, color: cs.outlineVariant),
                  Expanded(
                    child: TextButton.icon(
                      onPressed: () {
                        _composeCtrl.text = tpl.content;
                        setState(() {});
                        _tabCtrl.animateTo(0);
                      },
                      icon: const Icon(Icons.edit_note, size: 16),
                      label: const Text('入力欄に適用'),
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

  Widget _buildHistory(BuildContext context, ProjectProvider pp, ColorScheme cs) {
    if (pp.postHistory.isEmpty) {
      return const Padding(
        padding: EdgeInsets.symmetric(vertical: 8),
        child: Text('投稿履歴なし', style: TextStyle(color: Colors.grey, fontSize: 12)),
      );
    }
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          children: [
            Text('投稿履歴',
                style: TextStyle(fontSize: 11, color: cs.onSurfaceVariant)),
            const Spacer(),
            TextButton(
              onPressed: () => pp.clearHistory(),
              child: const Text('クリア', style: TextStyle(fontSize: 12)),
            ),
          ],
        ),
        ...pp.postHistory.take(5).map((h) => ListTile(
              dense: true,
              title: Text(
                h.text,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: const TextStyle(fontSize: 13),
              ),
              subtitle: Text(
                _formatDate(h.sentAt),
                style: const TextStyle(fontSize: 11),
              ),
              trailing: const Icon(Icons.chevron_right, size: 16),
              onTap: () {
                _composeCtrl.text = h.text;
                setState(() {});
              },
            )),
        const Divider(),
      ],
    );
  }

  String _formatDate(DateTime d) {
    return '${d.year}/${d.month.toString().padLeft(2, '0')}/${d.day.toString().padLeft(2, '0')}';
  }

  void _showTemplateEditor(BuildContext context, XTemplate? tpl) {
    final nameCtrl = TextEditingController(text: tpl?.name ?? '');
    final contentCtrl = TextEditingController(text: tpl?.content ?? '');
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
              Text(
                tpl == null ? '新しいテンプレート' : 'テンプレートを編集',
                style: const TextStyle(fontSize: 18, fontWeight: FontWeight.bold),
              ),
              const SizedBox(height: 16),
              TextField(
                controller: nameCtrl,
                decoration: const InputDecoration(labelText: 'テンプレート名'),
                autofocus: true,
              ),
              const SizedBox(height: 12),
              TextField(
                controller: contentCtrl,
                decoration: const InputDecoration(
                  labelText: 'テンプレート内容',
                  hintText: '{{変数}} で可変部分を指定',
                ),
                maxLines: 5,
              ),
              const SizedBox(height: 16),
              Row(
                children: [
                  if (tpl != null)
                    IconButton(
                      icon: Icon(Icons.delete_outline,
                          color: Theme.of(context).colorScheme.error),
                      onPressed: () {
                        context.read<ProjectProvider>().deleteTemplate(tpl.id);
                        Navigator.pop(ctx);
                      },
                    ),
                  const Spacer(),
                  TextButton(
                    onPressed: () => Navigator.pop(ctx),
                    child: const Text('キャンセル'),
                  ),
                  const SizedBox(width: 8),
                  FilledButton(
                    onPressed: () async {
                      if (nameCtrl.text.trim().isEmpty) return;
                      final pp = context.read<ProjectProvider>();
                      if (tpl == null) {
                        await pp.createTemplate(
                          nameCtrl.text.trim(),
                          contentCtrl.text.trim(),
                        );
                      } else {
                        await pp.updateTemplate(tpl.id,
                            name: nameCtrl.text.trim(),
                            content: contentCtrl.text.trim());
                      }
                      if (ctx.mounted) Navigator.pop(ctx);
                    },
                    child: const Text('保存'),
                  ),
                ],
              ),
            ],
          ),
        );
      },
    );
  }

  Future<void> _openXApp() async {
    final encoded = Uri.encodeComponent(_composeCtrl.text);
    final twitterUrl = Uri.parse('twitter://post?message=$encoded');
    final webUrl = Uri.parse(
        'https://twitter.com/intent/tweet?text=$encoded');
    if (await canLaunchUrl(twitterUrl)) {
      await launchUrl(twitterUrl);
    } else {
      await launchUrl(webUrl, mode: LaunchMode.externalApplication);
    }
  }

  Future<void> _share(BuildContext context, ProjectProvider pp) async {
    final text = _composeCtrl.text;
    await Share.share(text, subject: 'SunoCraft');
    pp.addPostHistory(text);
    HapticFeedback.lightImpact();
  }
}

class _HashtagBar extends StatelessWidget {
  final List<String> saved;
  final ValueChanged<String> onTap;
  final ValueChanged<String> onSave;
  final ValueChanged<String> onRemove;

  const _HashtagBar({
    required this.saved,
    required this.onTap,
    required this.onSave,
    required this.onRemove,
  });

  @override
  Widget build(BuildContext context) {
    final cs = Theme.of(context).colorScheme;
    return Wrap(
      spacing: 6,
      runSpacing: 6,
      children: [
        ...saved.map((tag) => InputChip(
              label: Text(tag, style: const TextStyle(fontSize: 12)),
              onPressed: () => onTap(tag),
              onDeleted: () => onRemove(tag),
              deleteIconColor: cs.onSurfaceVariant,
            )),
        ActionChip(
          avatar: Icon(Icons.add, size: 14, color: cs.primary),
          label: const Text('追加', style: TextStyle(fontSize: 12)),
          onPressed: () => _showAddHashtag(context),
        ),
      ],
    );
  }

  void _showAddHashtag(BuildContext context) {
    final ctrl = TextEditingController();
    showDialog(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('ハッシュタグを保存'),
        content: TextField(
          controller: ctrl,
          decoration: const InputDecoration(hintText: '#Suno'),
          autofocus: true,
        ),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('キャンセル')),
          TextButton(
            onPressed: () {
              var tag = ctrl.text.trim();
              if (tag.isEmpty) return;
              if (!tag.startsWith('#')) tag = '#$tag';
              onSave(tag);
              Navigator.pop(ctx);
            },
            child: const Text('保存'),
          ),
        ],
      ),
    );
  }
}
