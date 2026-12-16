import { ImageIcon, Video } from 'lucide-react';

export default function AwarenessMedia({
  url,
  mediaType = 'video',
  title = 'Awareness media',
  className = '',
}) {
  if (!url) {
    return (
      <div
        className={`flex aspect-video items-center justify-center bg-[#14243A] text-slate-400 ${className}`}
      >
        {mediaType === 'image' ? (
          <ImageIcon className="h-8 w-8" />
        ) : (
          <Video className="h-8 w-8" />
        )}
      </div>
    );
  }

  if (mediaType === 'image') {
    return (
      <div className={`bg-[#14243A] ${className}`}>
        <img
          src={url}
          alt={title}
          className="aspect-video w-full object-cover"
          loading="lazy"
        />
      </div>
    );
  }

  return (
    <div className={`bg-[#14243A] ${className}`}>
      <video
        controls
        preload="metadata"
        src={url}
        className="aspect-video w-full object-cover"
      >
        Your browser does not support embedded videos.
      </video>
    </div>
  );
}
