import React, { useCallback, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import type { GoldenAppleOverlayMode } from './GoldenAppleOverlay';

interface PhotoAsset {
  src: string;
  alt: string;
}

const FLOATING_PHOTOS: PhotoAsset[] = [
  {
    src: '/assets/aistudio/IMG_8558_be84ca14.jpeg',
    alt: 'Whitney and Trent memory',
  },
  {
    src: '/assets/aistudio/IMG_2135_c6957da1.jpeg',
    alt: 'Whitney Teacher of the Year celebration',
  },
  {
    src: '/assets/aistudio/IMG_8505_0ca1c0ed.jpeg',
    alt: 'Holiday memory with Whitney and Trent',
  },
  {
    src: '/assets/aistudio/image_61b218de.jpeg',
    alt: 'Whitney portrait memory',
  },
  {
    src: '/assets/aistudio/IMG_2437_840484a5.jpeg',
    alt: 'Whitney and Trent smiling together',
  },
  {
    src: '/assets/aistudio/IMG_1823_b7962e52.jpeg',
    alt: 'Whitney holding white hydrangeas',
  },
  {
    src: '/assets/aistudio/IMG_1934_34365fe5.jpeg',
    alt: 'Family gathering memory',
  },
  {
    src: '/assets/aistudio/IMG_8500_a4b83146.jpeg',
    alt: 'Whitney celebration night',
  },
  {
    src: '/assets/aistudio/IMG_3332_ccb4fbfc.jpeg',
    alt: 'Whitney and Trent outdoor memory',
  },
  {
    src: '/assets/aistudio/IMG_1829_6bb3508d.jpeg',
    alt: 'Whitney dinner memory',
  },
  {
    src: '/assets/aistudio/IMG_1831_d882f8fc.jpeg',
    alt: 'Whitney with family at dinner',
  },
  {
    src: '/assets/aistudio/IMG_1641_f13a8db9.jpeg',
    alt: 'Whitney celebration with friends',
  },
  {
    src: '/assets/aistudio/IMG_2053_d2e515d3.jpeg',
    alt: 'Matching pajama celebration memory',
  },
  {
    src: '/assets/whitney-portrait-cutout.png',
    alt: 'Whitney celebratory portrait',
  },
];

interface FloatingSlot {
  slotClass: string;
  initialIndex: number;
}

const FLOATING_SLOTS: FloatingSlot[] = [
  { slotClass: 'fp-card fp-slot-1', initialIndex: 0 },
  { slotClass: 'fp-card fp-slot-2', initialIndex: 2 },
  { slotClass: 'fp-card fp-slot-3', initialIndex: 4 },
  { slotClass: 'fp-card fp-slot-4', initialIndex: 7 },
  { slotClass: 'fp-card fp-slot-5 hidden sm:block', initialIndex: 9 },
  { slotClass: 'fp-card fp-slot-6 hidden sm:block', initialIndex: 11 },
];

interface FloatingPhotoBackdropProps {
  mode?: Exclude<GoldenAppleOverlayMode, null>;
}

export const FloatingPhotoBackdrop: React.FC<FloatingPhotoBackdropProps> = ({
  mode = 'intro',
}) => {
  const prefersReducedMotion = useReducedMotion();
  const [slotPhotoIndices, setSlotPhotoIndices] = useState<number[]>(() =>
    FLOATING_SLOTS.map((slot) => slot.initialIndex)
  );
  const [failedSrcs, setFailedSrcs] = useState<Record<string, boolean>>({});

  const advanceSlotPhoto = useCallback((slotPos: number) => {
    setSlotPhotoIndices((prev) => {
      const next = [...prev];
      next[slotPos] = (next[slotPos] + FLOATING_SLOTS.length) % FLOATING_PHOTOS.length;
      return next;
    });
  }, []);

  const handleImageError = useCallback((src: string) => {
    setFailedSrcs((prev) => (prev[src] ? prev : { ...prev, [src]: true }));
  }, []);

  return (
    <motion.div
      aria-hidden="true"
      initial={
        prefersReducedMotion
          ? { opacity: 0 }
          : mode === 'transition'
          ? { opacity: 0.35, scale: 0.96, y: 8 }
          : { opacity: 0 }
      }
      animate={
        prefersReducedMotion
          ? { opacity: 1 }
          : mode === 'transition'
          ? { opacity: 1, scale: 1.03, y: 0 }
          : { opacity: 1, scale: 1, y: 0 }
      }
      exit={
        prefersReducedMotion
          ? { opacity: 0 }
          : { opacity: 0, scale: 1.06 }
      }
      transition={
        mode === 'transition'
          ? {
              opacity: { duration: 0.65, ease: 'easeOut' },
              scale: { duration: 3.6, ease: [0.22, 1, 0.36, 1] },
              y: { duration: 3.6, ease: [0.22, 1, 0.36, 1] },
            }
          : { duration: 0.75, ease: 'easeOut' }
      }
      className="fp-backdrop"
    >
      {FLOATING_SLOTS.map((slot, slotPos) => {
        const photo = FLOATING_PHOTOS[slotPhotoIndices[slotPos] % FLOATING_PHOTOS.length];
        const isBroken = Boolean(failedSrcs[photo.src]);

        return (
          <div
            key={slot.slotClass}
            className={slot.slotClass}
            onAnimationIteration={() => advanceSlotPhoto(slotPos)}
          >
            {!isBroken ? (
              <img
                src={photo.src}
                alt={photo.alt}
                referrerPolicy="no-referrer"
                decoding="async"
                loading="eager"
                onError={() => handleImageError(photo.src)}
              />
            ) : (
              <div className="w-full h-full bg-radial from-[#D4AF37]/25 via-[#0D2B22]/35 to-transparent" />
            )}
          </div>
        );
      })}
    </motion.div>
  );
};

