import { useEffect, useState } from 'react';

export interface DeviceLayout {
  /** True when viewport width is phone/compact tablet (<= 880px) */
  isMobile: boolean;
  /** True when primary input is coarse/touchscreen */
  isTouch: boolean;
}

const MOBILE_QUERY = '(max-width: 880px)';
const COARSE_QUERY = '(pointer: coarse)';

function readLayout(): DeviceLayout {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return { isMobile: false, isTouch: false };
  }
  const isMobile = window.matchMedia(MOBILE_QUERY).matches;
  const isTouch =
    window.matchMedia(COARSE_QUERY).matches ||
    (typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0);
  return { isMobile, isTouch };
}

export function useDeviceLayout(): DeviceLayout {
  const [layout, setLayout] = useState<DeviceLayout>(readLayout);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return;
    }
    const mobileMq = window.matchMedia(MOBILE_QUERY);
    const coarseMq = window.matchMedia(COARSE_QUERY);

    const handleChange = () => {
      setLayout(readLayout());
    };

    mobileMq.addEventListener('change', handleChange);
    coarseMq.addEventListener('change', handleChange);
    return () => {
      mobileMq.removeEventListener('change', handleChange);
      coarseMq.removeEventListener('change', handleChange);
    };
  }, []);

  return layout;
}
