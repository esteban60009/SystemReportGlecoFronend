import { useState, useEffect } from 'react';

export const useResponsive = () => {
  const [isMobile, setIsMobile] = useState(window.innerWidth < 768);
  const [isTablet, setIsTablet] = useState(
    window.innerWidth >= 768 && window.innerWidth < 1024
  );
  const [isDesktop, setIsDesktop] = useState(window.innerWidth >= 1024);
  const [screenSize, setScreenSize] = useState(window.innerWidth);
  const [hasTouch, setHasTouch] = useState('ontouchstart' in window || navigator.maxTouchPoints > 0);

  useEffect(() => {
    const handleResize = () => {
      const width = window.innerWidth;
      setScreenSize(width);
      setIsMobile(width < 768);
      setIsTablet(width >= 768 && width < 1024);
      setIsDesktop(width >= 1024);
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  return { 
    isMobile, 
    isTablet, 
    isDesktop, 
    screenSize, 
    hasTouch,
    isMobileOrTablet: isMobile || isTablet
  };
};

export default useResponsive;