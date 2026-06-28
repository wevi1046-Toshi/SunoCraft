import 'package:flutter/material.dart';
import 'package:photo_manager/photo_manager.dart';

class PhotoGrid extends StatelessWidget {
  final List<AssetEntity> assets;
  final Set<String> selectedIds;
  final bool selectionMode;
  final void Function(AssetEntity asset) onTap;
  final void Function(AssetEntity asset) onLongPress;
  final int crossAxisCount;

  const PhotoGrid({
    super.key,
    required this.assets,
    required this.selectedIds,
    required this.selectionMode,
    required this.onTap,
    required this.onLongPress,
    this.crossAxisCount = 3,
  });

  @override
  Widget build(BuildContext context) {
    final cs = Theme.of(context).colorScheme;

    return GridView.builder(
      padding: const EdgeInsets.all(2),
      gridDelegate: SliverGridDelegateWithFixedCrossAxisCount(
        crossAxisCount: crossAxisCount,
        crossAxisSpacing: 2,
        mainAxisSpacing: 2,
      ),
      itemCount: assets.length,
      itemBuilder: (_, i) {
        final asset = assets[i];
        final isSelected = selectedIds.contains(asset.id);

        return GestureDetector(
          onTap: () => onTap(asset),
          onLongPress: () => onLongPress(asset),
          child: Stack(
            fit: StackFit.expand,
            children: [
              AssetEntityImage(
                asset,
                isOriginal: false,
                thumbnailSize: const ThumbnailSize.square(200),
                fit: BoxFit.cover,
                loadingBuilder: (_, child, loadingProgress) {
                  if (loadingProgress == null) return child;
                  return Container(
                    color: cs.surfaceContainerHighest,
                    child: const Center(
                      child: SizedBox(
                        width: 20,
                        height: 20,
                        child: CircularProgressIndicator(strokeWidth: 2),
                      ),
                    ),
                  );
                },
              ),
              if (selectionMode)
                AnimatedContainer(
                  duration: const Duration(milliseconds: 150),
                  decoration: BoxDecoration(
                    color: isSelected
                        ? cs.primary.withOpacity(0.4)
                        : Colors.transparent,
                  ),
                ),
              if (selectionMode)
                Positioned(
                  top: 6,
                  right: 6,
                  child: AnimatedScale(
                    scale: selectionMode ? 1.0 : 0.0,
                    duration: const Duration(milliseconds: 150),
                    child: Container(
                      width: 22,
                      height: 22,
                      decoration: BoxDecoration(
                        shape: BoxShape.circle,
                        color: isSelected ? cs.primary : Colors.white.withOpacity(0.7),
                        border: Border.all(
                          color: isSelected ? cs.primary : Colors.grey,
                          width: 1.5,
                        ),
                      ),
                      child: isSelected
                          ? const Icon(Icons.check, color: Colors.white, size: 14)
                          : null,
                    ),
                  ),
                ),
            ],
          ),
        );
      },
    );
  }
}
