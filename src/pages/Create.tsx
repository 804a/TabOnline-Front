import { AlphaTabApi } from '@coderline/alphatab';
import { useEffect, useRef, useState } from 'react';

export function Create() {
  const elementRef = useRef<HTMLDivElement>(null);
  const apiRef = useRef<AlphaTabApi | null>(null);
  const [playerReady, setPlayerReady] = useState(false);

  useEffect(() => {
    if (!elementRef.current) return;

    // Создаем экземпляр API
    const api = new AlphaTabApi(elementRef.current, {
      core: {
        file: './public/song.gp', // Путь к файлу
        fontDirectory: '/font/',   // Путь к шрифту Bravura
      },
      player: {
        enablePlayer: true,
        soundFont: '/soundfont/sonivox.sf2', // Путь к SoundFont
      },
    });

    apiRef.current = api;
    api.playerReady.on(() => setPlayerReady(true));

    // Очистка при размонтировании
    return () => {
      api.destroy();
    };
  }, []);

  return (
    <div>
      <button 
        disabled={!playerReady} 
        onClick={() => apiRef.current?.playPause()}
      >
        Play / Pause
      </button>
      {/* Этот div будет контейнером для нот */}
      <div ref={elementRef} />
    </div>
  );
  
}

export default Create;