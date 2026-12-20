import { useEffect, useState } from 'react';

interface RecipeImageProps {
  src: string;
  alt: string;
  emoji: string;
  gradient: string;
  className?: string;
  emojiClassName?: string;
  eager?: boolean;
  sizeHint?: string;
}

/**
 * Remote photo with a designed gradient + emoji fallback.
 * The card never collapses or shows a broken image if the network is offline.
 */
export function RecipeImage({
  src,
  alt,
  emoji,
  gradient,
  className = '',
  emojiClassName = 'text-6xl',
  eager = false,
  sizeHint,
}: RecipeImageProps) {
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setLoaded(false);
    setFailed(false);
  }, [src]);

  return (
    <div className={`relative overflow-hidden bg-gradient-to-br ${gradient} ${className}`}>
      <div className="absolute inset-0 grain opacity-60" aria-hidden="true" />
      <div className="absolute inset-0 flex items-center justify-center" aria-hidden="true">
        <span className={`${emojiClassName} drop-shadow-sm`}>{emoji}</span>
      </div>
      {!failed && (
        <img
          src={src}
          alt={alt}
          loading={eager ? 'eager' : 'lazy'}
          decoding="async"
          sizes={sizeHint}
          onLoad={() => setLoaded(true)}
          onError={() => setFailed(true)}
          className={`relative h-full w-full object-cover transition-opacity duration-500 ${
            loaded ? 'opacity-100' : 'opacity-0'
          }`}
        />
      )}
    </div>
  );
}
