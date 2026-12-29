import { useWindowDimensions } from 'react-native';

/**
 * Adaptive layout hook supporting small phones (<=360px), standard phones (375–430px),
 * foldables (600px), and tablets/landscape (>=768px) with consistent spacing and grid columns.
 */
export function useResponsive() {
  const { width, height } = useWindowDimensions();
  const isSmallPhone = width < 370;
  const isTablet = width >= 768;
  const isLargeTablet = width >= 1024;
  const isLandscape = width > height;

  const horizontalPadding = isLargeTablet ? 32 : isTablet ? 24 : isSmallPhone ? 12 : 16;
  const contentMaxWidth = isLargeTablet ? 1040 : isTablet ? 820 : width;
  const kpiColumns = isTablet ? 4 : 2;
  const cardColumns = isLargeTablet ? 3 : isTablet ? 2 : 1;

  const fontScale = (size: number) => {
    if (isSmallPhone) return Math.round(size * 0.92);
    if (isTablet) return Math.round(size * 1.06);
    return size;
  };

  return {
    width,
    height,
    isSmallPhone,
    isTablet,
    isLargeTablet,
    isLandscape,
    horizontalPadding,
    contentMaxWidth,
    kpiColumns,
    cardColumns,
    fontScale,
  };
}
