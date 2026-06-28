import 'package:flutter/material.dart';

class FilterBar extends StatelessWidget {
  final List<String> tags;
  final String? activeTag;
  final bool favoritesOnly;
  final void Function(String? tag) onTagTap;
  final VoidCallback onFavoritesTap;

  const FilterBar({
    super.key,
    required this.tags,
    required this.activeTag,
    required this.favoritesOnly,
    required this.onTagTap,
    required this.onFavoritesTap,
  });

  @override
  Widget build(BuildContext context) {
    final cs = Theme.of(context).colorScheme;

    if (tags.isEmpty && !favoritesOnly) {
      return const SizedBox.shrink();
    }

    return SizedBox(
      height: 44,
      child: ListView(
        scrollDirection: Axis.horizontal,
        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 6),
        children: [
          _FilterChip(
            label: 'お気に入り',
            icon: favoritesOnly ? Icons.favorite : Icons.favorite_border,
            isActive: favoritesOnly,
            activeColor: Colors.red,
            onTap: onFavoritesTap,
          ),
          ...tags.map((tag) => _FilterChip(
                label: tag,
                icon: Icons.label_outline,
                isActive: activeTag == tag,
                activeColor: cs.primary,
                onTap: () => onTagTap(activeTag == tag ? null : tag),
              )),
        ],
      ),
    );
  }
}

class _FilterChip extends StatelessWidget {
  final String label;
  final IconData icon;
  final bool isActive;
  final Color activeColor;
  final VoidCallback onTap;

  const _FilterChip({
    required this.label,
    required this.icon,
    required this.isActive,
    required this.activeColor,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    final cs = Theme.of(context).colorScheme;
    return Padding(
      padding: const EdgeInsets.only(right: 6),
      child: GestureDetector(
        onTap: onTap,
        child: AnimatedContainer(
          duration: const Duration(milliseconds: 150),
          padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
          decoration: BoxDecoration(
            color: isActive ? activeColor.withOpacity(0.15) : cs.surfaceContainerHighest,
            borderRadius: BorderRadius.circular(20),
            border: Border.all(
              color: isActive ? activeColor : cs.outlineVariant,
              width: isActive ? 1.5 : 1,
            ),
          ),
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              Icon(icon, size: 12, color: isActive ? activeColor : cs.onSurfaceVariant),
              const SizedBox(width: 4),
              Text(
                label,
                style: TextStyle(
                  fontSize: 12,
                  color: isActive ? activeColor : cs.onSurfaceVariant,
                  fontWeight: isActive ? FontWeight.w600 : FontWeight.normal,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
