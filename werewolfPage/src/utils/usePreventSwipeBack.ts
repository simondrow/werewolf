import { useEffect } from "react";

export const usePreventSwipeBack = () => {
  useEffect(() => {
    let startX = 0;
    let startY = 0;

    const handleTouchStart = (e: TouchEvent) => {
      startX = e.touches[0].clientX;
      startY = e.touches[0].clientY;
    };

    const handleTouchMove = (e: TouchEvent) => {
      const deltaX = e.touches[0].clientX - startX;
      const deltaY = e.touches[0].clientY - startY;

      // 判断是否为水平滑动
      const isHorizontalSwipe = Math.abs(deltaX) > Math.abs(deltaY);

      // 判断是否从边缘开始（左边缘或右边缘）
      const isFromLeftEdge = startX < 50;
      const isFromRightEdge = startX > window.innerWidth - 50;
      const isFromEdge = isFromLeftEdge || isFromRightEdge;

      // 阻止所有边缘水平滑动
      if (isHorizontalSwipe && isFromEdge) {
        e.preventDefault();
      }
    };

    document.addEventListener("touchstart", handleTouchStart, {
      passive: false,
    });
    document.addEventListener("touchmove", handleTouchMove, { passive: false });

    return () => {
      document.removeEventListener("touchstart", handleTouchStart);
      document.removeEventListener("touchmove", handleTouchMove);
    };
  }, []);
};
