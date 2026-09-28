import React, { useState, useEffect } from 'react';
import { getSafeImage, DEFAULT_BATIK_IMAGE } from '../../data/batikPatterns';
import { useStorageSignedUrl } from '../../services/storageService';

interface SafeImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  src?: string | null;
  fallback?: string;
  alt: string;
}

export const SafeImage: React.FC<SafeImageProps> = ({
  src,
  fallback = DEFAULT_BATIK_IMAGE,
  alt,
  className,
  ...props
}) => {
  const { url: signedUrl } = useStorageSignedUrl(src, fallback);
  const [imgSrc, setImgSrc] = useState<string>(() => getSafeImage(signedUrl, fallback));

  useEffect(() => {
    setImgSrc(getSafeImage(signedUrl, fallback));
  }, [signedUrl, fallback]);

  return (
    <img
      {...props}
      src={imgSrc}
      alt={alt}
      onError={() => {
        if (imgSrc !== fallback) {
          setImgSrc(fallback);
        }
      }}
      referrerPolicy="no-referrer"
      className={className}
    />
  );
};

