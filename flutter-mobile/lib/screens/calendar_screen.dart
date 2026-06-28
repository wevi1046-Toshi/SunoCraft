import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:table_calendar/table_calendar.dart';
import 'package:intl/intl.dart';

import '../models/models.dart';
import '../providers/project_provider.dart';
import '../theme.dart';
import 'project_detail_screen.dart';

class CalendarScreen extends StatefulWidget {
  const CalendarScreen({super.key});

  @override
  State<CalendarScreen> createState() => _CalendarScreenState();
}

class _CalendarScreenState extends State<CalendarScreen> {
  DateTime _focusedDay = DateTime.now();
  DateTime? _selectedDay;

  @override
  Widget build(BuildContext context) {
    final pp = context.watch<ProjectProvider>();
    final cs = Theme.of(context).colorScheme;

    final selectedProjects = _selectedDay != null
        ? pp.getProjectsForDate(_selectedDay!)
        : <Project>[];

    final upcomingProjects = pp.projects
        .where((p) {
          final d = p.publishDate ?? p.productionDate;
          return d != null && d.isAfter(DateTime.now());
        })
        .toList()
      ..sort((a, b) {
        final da = a.publishDate ?? a.productionDate ?? DateTime.now();
        final db = b.publishDate ?? b.productionDate ?? DateTime.now();
        return da.compareTo(db);
      });

    return Scaffold(
      appBar: AppBar(title: const Text('カレンダー')),
      body: Column(
        children: [
          Card(
            margin: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
            child: TableCalendar<Project>(
              locale: 'ja_JP',
              firstDay: DateTime(2020),
              lastDay: DateTime(2030),
              focusedDay: _focusedDay,
              selectedDayPredicate: (d) => isSameDay(d, _selectedDay),
              onDaySelected: (selected, focused) {
                setState(() {
                  _selectedDay = selected;
                  _focusedDay = focused;
                });
              },
              onPageChanged: (day) => setState(() => _focusedDay = day),
              eventLoader: pp.getProjectsForDate,
              calendarStyle: CalendarStyle(
                selectedDecoration: BoxDecoration(
                  color: cs.primary,
                  shape: BoxShape.circle,
                ),
                todayDecoration: BoxDecoration(
                  color: cs.primaryContainer,
                  shape: BoxShape.circle,
                ),
                todayTextStyle: TextStyle(color: cs.onPrimaryContainer),
                markerDecoration: BoxDecoration(
                  color: cs.secondary,
                  shape: BoxShape.circle,
                ),
                markersMaxCount: 3,
              ),
              headerStyle: const HeaderStyle(
                formatButtonVisible: false,
                titleCentered: true,
              ),
              daysOfWeekStyle: DaysOfWeekStyle(
                weekendStyle: TextStyle(color: cs.error),
              ),
            ),
          ),
          Expanded(
            child: SingleChildScrollView(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  if (_selectedDay != null && selectedProjects.isNotEmpty) ...[
                    _SectionHeader(
                      DateFormat('M月d日（E）', 'ja').format(_selectedDay!),
                    ),
                    ...selectedProjects.map((p) => _ProjectListTile(
                          project: p,
                          selectedDate: _selectedDay!,
                          onTap: () => Navigator.of(context).push(
                            MaterialPageRoute(
                              builder: (_) => ProjectDetailScreen(projectId: p.id),
                            ),
                          ),
                        )),
                    const Divider(height: 24),
                  ],
                  if (upcomingProjects.isNotEmpty) ...[
                    const _SectionHeader('直近の予定'),
                    ...upcomingProjects.take(5).map((p) {
                      final date = p.publishDate ?? p.productionDate!;
                      return _ProjectListTile(
                        project: p,
                        selectedDate: date,
                        onTap: () => Navigator.of(context).push(
                          MaterialPageRoute(
                            builder: (_) => ProjectDetailScreen(projectId: p.id),
                          ),
                        ),
                      );
                    }),
                  ],
                  if (upcomingProjects.isEmpty && (_selectedDay == null || selectedProjects.isEmpty))
                    const Padding(
                      padding: EdgeInsets.all(32),
                      child: Center(
                        child: Column(
                          children: [
                            Icon(Icons.event_note_outlined, size: 48, color: Colors.grey),
                            SizedBox(height: 12),
                            Text(
                              '制作日や公開日を設定すると\nカレンダーに表示されます',
                              textAlign: TextAlign.center,
                              style: TextStyle(color: Colors.grey, fontSize: 13),
                            ),
                          ],
                        ),
                      ),
                    ),
                  const SizedBox(height: 16),
                ],
              ),
            ),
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
      padding: const EdgeInsets.fromLTRB(16, 12, 16, 6),
      child: Text(
        title,
        style: TextStyle(
          fontSize: 11,
          fontWeight: FontWeight.w600,
          letterSpacing: 0.8,
          color: Theme.of(context).colorScheme.onSurfaceVariant,
        ),
      ),
    );
  }
}

class _ProjectListTile extends StatelessWidget {
  final Project project;
  final DateTime selectedDate;
  final VoidCallback onTap;
  const _ProjectListTile({
    required this.project,
    required this.selectedDate,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    final color = AppTheme.statusColor(project.status);
    final isPublish = project.publishDate != null &&
        isSameDay(project.publishDate!, selectedDate);

    return ListTile(
      leading: Container(
        width: 48,
        height: 48,
        decoration: BoxDecoration(
          color: color.withOpacity(0.15),
          borderRadius: BorderRadius.circular(10),
        ),
        child: Icon(AppTheme.statusIcon(project.status), color: color),
      ),
      title: Text(project.name, style: const TextStyle(fontWeight: FontWeight.w600)),
      subtitle: Text(
        '${AppTheme.statusLabel(project.status)}  •  ${isPublish ? "公開予定" : "制作予定"}',
        style: TextStyle(fontSize: 12, color: Theme.of(context).colorScheme.onSurfaceVariant),
      ),
      trailing: Container(
        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
        decoration: BoxDecoration(
          color: color.withOpacity(0.15),
          borderRadius: BorderRadius.circular(8),
        ),
        child: Text(
          AppTheme.statusLabel(project.status),
          style: TextStyle(fontSize: 10, color: color, fontWeight: FontWeight.bold),
        ),
      ),
      onTap: onTap,
    );
  }
}
