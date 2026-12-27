import React, { useState, useEffect, useRef } from 'react';
import { CarFront } from 'lucide-react';
import { isSpecialFilePathUrl, resolveWikiFileToCdnUrl } from '../services/forzaWikiApi';

interface WikiCarImageProps {
  src?: string;
  alt: string;
  className?: string;
  theme?: 'light' | 'dark';
}

function normalizeDirectUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  if (!trimmed) return '';
  return trimmed.startsWith('//') ? `https:${trimmed}` : trimmed;
}

function cleanWikiaUrl(rawUrl: string): string {
  const url = normalizeDirectUrl(rawUrl);
  if (!url) return '';
  if (url.includes('wikia.nocookie.net') && url.includes('/revision/latest/')) {
    const base = url.split('/revision/latest')[0];
    return `${base}/revision/latest?cb=1`;
  }
  return url;
}

export const WikiCarImage: React.FC<WikiCarImageProps> = ({
  src,
  alt,
  className = 'w-full h-full object-cover',
  theme = 'light',
}) => {
  const isLight = theme === 'light';
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [isVisible, setIsVisible] = useState<boolean>(
    typeof IntersectionObserver === 'undefined'
  );
  const [resolvedCdnUrl, setResolvedCdnUrl] = useState<string | null>(null);
  const [attempt, setAttempt] = useState<number>(0);
  const [loaded, setLoaded] = useState<boolean>(false);

  const directSrc = src ? normalizeDirectUrl(src) : '';
  const needsCdnResolution =
    Boolean(src) &&
    (isSpecialFilePathUrl(directSrc) || /^File:/i.test((src || '').trim()));

  useEffect(() => {
    setAttempt(0);
    setLoaded(false);
    setResolvedCdnUrl(null);
  }, [src]);

  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') {
      setIsVisible(true);
      return;
    }
    const el = containerRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setIsVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: '240px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!needsCdnResolution || !isVisible || !src) return;
    let cancelled = false;
    resolveWikiFileToCdnUrl(src).then((cdnUrl) => {
      if (!cancelled && cdnUrl && !isSpecialFilePathUrl(cdnUrl)) {
        setResolvedCdnUrl(cdnUrl);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [src, needsCdnResolution, isVisible]);

  // Never pass Special:FilePath URLs directly into <img> (Fandom blocks them in browser requests)
  const effectiveSrc = needsCdnResolution ? resolvedCdnUrl || '' : directSrc;
  const safeDirectSrc =
    effectiveSrc && !isSpecialFilePathUrl(effectiveSrc) ? effectiveSrc : '';
  const cleanedWikiaSrc = safeDirectSrc ? cleanWikiaUrl(safeDirectSrc) : '';
  const hasCleanedFallback =
    Boolean(cleanedWikiaSrc) && cleanedWikiaSrc !== safeDirectSrc;
  const maxAttempts = hasCleanedFallback ? 2 : 1;
  const showImage = Boolean(safeDirectSrc) && attempt < maxAttempts;
  const activeSrc =
    attempt === 1 && hasCleanedFallback ? cleanedWikiaSrc : safeDirectSrc;

  return (
    <div
      ref={containerRef}
      className={`w-full h-full relative overflow-hidden select-none ${
        isLight
          ? 'bg-gradient-to-br from-[#F4F5F7] via-[#EAECEF] to-[#DDE1E7] text-zinc-400'
          : 'bg-gradient-to-br from-[#181B22] via-[#12151B] to-[#0C0E12] text-zinc-600'
      }`}
    >
      {/* Clean FH6 STUDIO fallback backdrop shown while loading or if CDN is unreachable */}
      {!loaded && (
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <div
            className={`absolute inset-x-0 bottom-0 h-1/3 border-t ${
              isLight
                ? 'bg-white/40 border-zinc-300/60'
                : 'bg-white/[0.02] border-white/5'
            }`}
          />
          <CarFront
            className={`w-8 h-8 relative z-10 ${
              isLight ? 'text-zinc-400/80' : 'text-zinc-600'
            }`}
            strokeWidth={1.5}
          />
          <span
            className={`text-[9px] font-mono font-bold uppercase tracking-widest mt-1 relative z-10 ${
              isLight ? 'text-zinc-400' : 'text-zinc-600'
            }`}
          >
            FH6 STUDIO
          </span>
        </div>
      )}

      {showImage && (
        <img
          src={activeSrc}
          alt={alt}
          referrerPolicy="no-referrer"
          loading="lazy"
          onLoad={() => setLoaded(true)}
          onError={() => {
            setLoaded(false);
            setAttempt((prev) => prev + 1);
          }}
          className={`${className} relative z-10 transition-opacity duration-200 ${
            loaded ? 'opacity-100' : 'opacity-0'
          }`}
        />
      )}
    </div>
  );
};