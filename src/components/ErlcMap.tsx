import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ExternalLink, LocateFixed, Map as MapIcon, Minus, Plus } from 'lucide-react';
import { CITY_TILE_GRID, CITY_TILE_PRESENCE, LOCAL_DETAIL_TILES } from '../data/erlcTiles';

/**
 * Mappa interattiva di Liberty County (ER:LC, mappa autunno 2026).
 * - Livello 4: copertura completa della città, ospitata in locale (public/map/tiles).
 * - Livelli 5-7: dettaglio locale attorno a La Mesa; fuori da La Mesa i riquadri
 *   mancanti vengono richiesti online e, se non disponibili, si usa il livello precedente.
 * Il punto di La Mesa viene dai dati overlay: "La Mesa Restaurant" [38998, 89503].
 */

const MAP_PX = 120000;
const TILE_SCREEN = 560;
const HOME = { x: 38998, y: 89503 };
const CITY_CENTER = { x: 60000, y: 60000 };
const MIN_ZOOM = 4;
const MAX_ZOOM = 7;
const REMOTE_BASE = 'https://erlc-tools.com/map-tiles/fall2026';
// Contatore per spalmare i tentativi di ricaricamento dei riquadri.
let retrySeq = 0;

type Center = { x: number; y: number };
type TileRef = { level: number; x: number; y: number };

const tileKey = (x: number, y: number) => `${x}_${y}`;

const LOCAL_SETS: Record<number, Set<string>> = {};
const LOCAL_TILES: Record<number, TileRef[]> = { 5: [], 6: [], 7: [] };
for (const [levelKey, list] of Object.entries(LOCAL_DETAIL_TILES)) {
  const level = Number(levelKey);
  LOCAL_SETS[level] = new Set(list.map(([x, y]) => tileKey(x, y)));
  LOCAL_TILES[level] = list.map(([x, y]) => ({ level, x, y }));
}

// Riquadri panoramici (livello 4) che compongono l'intera città.
const CITY_TILES: TileRef[] = [];
{
  const grid = CITY_TILE_GRID[4];
  const bitmap = CITY_TILE_PRESENCE[4] ?? '';
  for (let y = 0; y < grid; y += 1) {
    for (let x = 0; x < grid; x += 1) {
      if (bitmap[y * grid + x] === '1') CITY_TILES.push({ level: 4, x, y });
    }
  }
}

export default function ErlcMap() {
  const [zoom, setZoom] = useState(6);
  const [center, setCenter] = useState<Center>(HOME);
  const [cityView, setCityView] = useState(false);
  const [size, setSize] = useState({ w: 560, h: 480 });
  const viewportRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{ pointerId: number; startX: number; startY: number; startCenter: Center } | null>(null);

  useEffect(() => {
    const element = viewportRef.current;
    if (!element) return;
    const measure = () => setSize({ w: element.clientWidth, h: element.clientHeight });
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const worldTileSize = useCallback((level: number) => MAP_PX / CITY_TILE_GRID[level], []);
  const levelScale = TILE_SCREEN / worldTileSize(zoom);
  // Vista città: l'intera mappa (120.000 px) entra nel riquadro, con un piccolo margine.
  const fitScale = Math.min(
    Math.max(size.w - 24, 120) / MAP_PX,
    Math.max(size.h - 24, 120) / MAP_PX,
  );
  const scale = cityView ? fitScale : levelScale;
  const viewCenter = cityView ? CITY_CENTER : center;

  const clampCenter = useCallback(
    (next: Center, nextZoom: number, viewport: { w: number; h: number }): Center => {
      const nextScale = TILE_SCREEN / (MAP_PX / CITY_TILE_GRID[nextZoom]);
      const halfW = viewport.w / 2 / nextScale;
      const halfH = viewport.h / 2 / nextScale;
      const clampAxis = (value: number, half: number) => {
        const low = half;
        const high = MAP_PX - half;
        if (low >= high) return MAP_PX / 2;
        return Math.min(high, Math.max(low, value));
      };
      return { x: clampAxis(next.x, halfW), y: clampAxis(next.y, halfH) };
    },
    [],
  );

  const changeZoom = useCallback(
    (nextZoom: number, anchor?: Center) => {
      setCityView(false);
      const clampedZoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, nextZoom));
      setZoom(clampedZoom);
      setCenter((current) => clampCenter(anchor ?? current, clampedZoom, size));
    },
    [clampCenter, size],
  );

  const reset = () => {
    setCityView(false);
    setZoom(6);
    setCenter(clampCenter(HOME, 6, size));
  };

  const goToCity = () => {
    dragRef.current = null;
    setCityView(true);
  };

  const zoomIntoCity = () => {
    setCityView(false);
    setZoom(MIN_ZOOM);
    setCenter(clampCenter(CITY_CENTER, MIN_ZOOM, size));
  };

  const onPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (cityView) return;
    if (event.button !== 0 && event.pointerType === 'mouse') return;
    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      startCenter: center,
    };
  };

  const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (cityView || !drag || drag.pointerId !== event.pointerId) return;
    const dx = (event.clientX - drag.startX) / scale;
    const dy = (event.clientY - drag.startY) / scale;
    setCenter(clampCenter({ x: drag.startCenter.x - dx, y: drag.startCenter.y - dy }, zoom, size));
  };

  const endDrag = (event: React.PointerEvent<HTMLDivElement>) => {
    if (dragRef.current?.pointerId === event.pointerId) dragRef.current = null;
  };

  const onKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const { key } = event;
    if (cityView) {
      if (key === '+' || key === '=') {
        event.preventDefault();
        zoomIntoCity();
      } else if (key === 'Home') {
        event.preventDefault();
        reset();
      }
      return;
    }
    const panStep = 130 / scale;
    if (key === 'ArrowLeft' || key === 'ArrowRight' || key === 'ArrowUp' || key === 'ArrowDown') {
      event.preventDefault();
      setCenter((current) => {
        const next = { ...current };
        if (key === 'ArrowLeft') next.x -= panStep;
        if (key === 'ArrowRight') next.x += panStep;
        if (key === 'ArrowUp') next.y -= panStep;
        if (key === 'ArrowDown') next.y += panStep;
        return clampCenter(next, zoom, size);
      });
    } else if (key === '+' || key === '=') {
      event.preventDefault();
      changeZoom(zoom + 1);
    } else if (key === '-' || key === '_') {
      event.preventDefault();
      changeZoom(zoom - 1);
    } else if (key === 'Home') {
      event.preventDefault();
      reset();
    }
  };

  const translateX = size.w / 2 - viewCenter.x * scale;
  const translateY = size.h / 2 - viewCenter.y * scale;
  const markerVisible =
    Math.abs(viewCenter.x - HOME.x) <= size.w / 2 / scale + 20 && Math.abs(viewCenter.y - HOME.y) <= size.h / 2 / scale + 20;

  const isVisible = useCallback(
    (tile: TileRef) => {
      const world = worldTileSize(tile.level);
      const halfW = size.w / 2 / scale;
      const halfH = size.h / 2 / scale;
      const x0 = tile.x * world;
      const y0 = tile.y * world;
      return (
        x0 + world > viewCenter.x - halfW &&
        x0 < viewCenter.x + halfW &&
        y0 + world > viewCenter.y - halfH &&
        y0 < viewCenter.y + halfH
      );
    },
    [scale, size.h, size.w, viewCenter.x, viewCenter.y, worldTileSize],
  );

  // Livello 4 locale (tutta la città): base sempre presente, intera in Vista città.
  // In Vista città si usa un'unica immagine d'insieme (una sola richiesta), senza i 166 riquadri.
  const baseTiles = useMemo(() => (cityView ? [] : CITY_TILES.filter(isVisible)), [cityView, isVisible]);

  // Livelli di dettaglio 5-7: locali attorno a La Mesa + richieste online per il resto della città.
  const detailLayers = useMemo(() => {
    const layers: Array<{ level: number; local: TileRef[]; remote: TileRef[] }> = [];
    if (cityView || zoom <= MIN_ZOOM) return layers;
    const halfW = size.w / 2 / scale;
    const halfH = size.h / 2 / scale;
    for (let level = 5; level <= zoom; level += 1) {
      const grid = CITY_TILE_GRID[level];
      const world = worldTileSize(level);
      const minX = Math.max(0, Math.floor((viewCenter.x - halfW) / world));
      const maxX = Math.min(grid - 1, Math.floor((viewCenter.x + halfW) / world));
      const minY = Math.max(0, Math.floor((viewCenter.y - halfH) / world));
      const maxY = Math.min(grid - 1, Math.floor((viewCenter.y + halfH) / world));
      const localSet = LOCAL_SETS[level] ?? new Set<string>();
      const remote: TileRef[] = [];
      for (let y = minY; y <= maxY; y += 1) {
        for (let x = minX; x <= maxX; x += 1) {
          if (!localSet.has(tileKey(x, y))) remote.push({ level, x, y });
        }
      }
      const local = (LOCAL_TILES[level] ?? []).filter(isVisible);
      layers.push({ level, local, remote });
    }
    return layers;
  }, [cityView, isVisible, scale, size.h, size.w, viewCenter.x, viewCenter.y, worldTileSize, zoom]);

  const tileStyle = (tile: TileRef): React.CSSProperties => {
    const world = worldTileSize(tile.level);
    const tileScreen = world * scale;
    return {
      left: tile.x * world * scale,
      top: tile.y * world * scale,
      width: tileScreen + 0.6,
      height: tileScreen + 0.6,
    };
  };

  // Se un riquadro non arriva (rete lenta o molte richieste insieme), riprova un paio di volte
  // spalmando i nuovi tentativi nel tempo per non affollare il server.
  const handleTileError = (event: React.SyntheticEvent<HTMLImageElement>) => {
    const img = event.currentTarget;
    const attempt = Number(img.dataset.retry ?? '0');
    img.style.visibility = 'hidden';
    if (attempt >= 3) return;
    const base = img.dataset.src;
    if (!base) return;
    const nextAttempt = attempt + 1;
    img.dataset.retry = String(nextAttempt);
    retrySeq = (retrySeq + 1) % 14;
    const delay = 360 * nextAttempt + retrySeq * 110;
    window.setTimeout(() => {
      if (!img.isConnected) return;
      img.style.visibility = '';
      img.src = `${base}${base.includes('?') ? '&' : '?'}r=${nextAttempt}`;
    }, delay);
  };

  return (
    <div className="erlc-map">
      <div
        ref={viewportRef}
        className={`erlc-map__viewport${cityView ? ' is-city' : ''}`}
        role="application"
        tabIndex={0}
        aria-label="Mappa interattiva di Liberty County con la posizione di La Mesa. Trascina per esplorare tutta la città, usa i pulsanti o i tasti più e meno per lo zoom, il mirino per tornare a La Mesa."
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onKeyDown={onKeyDown}
      >
        <div
          className="erlc-map__layer"
          style={{ transform: `translate3d(${translateX.toFixed(2)}px, ${translateY.toFixed(2)}px, 0)` }}
        >
          {cityView && (
            <img
              key="city-overview"
              className="erlc-map__tile erlc-map__overview"
              src="/map/city-overview.webp"
              data-src="/map/city-overview.webp"
              alt=""
              draggable={false}
              decoding="async"
              onError={handleTileError}
              style={{ left: 0, top: 0, width: MAP_PX * scale, height: MAP_PX * scale }}
            />
          )}

          {baseTiles.map((tile) => (
            <img
              key={`base-${tile.x}-${tile.y}`}
              className="erlc-map__tile erlc-map__tile--base"
              src={`/map/tiles/z4_${tile.x}_${tile.y}.webp`}
              data-src={`/map/tiles/z4_${tile.x}_${tile.y}.webp`}
              alt=""
              draggable={false}
              loading="eager"
              decoding="async"
              onError={handleTileError}
              style={tileStyle(tile)}
            />
          ))}

          {detailLayers.map(({ level, local, remote }) => (
            <div key={`layer-${level}`} className="erlc-map__detail">
              {remote.map((tile) => (
                <img
                  key={`remote-${level}-${tile.x}-${tile.y}`}
                  className="erlc-map__tile erlc-map__tile--remote"
                  src={`${REMOTE_BASE}/z${level}/${tile.x}_${tile.y}.webp`}
                  data-src={`${REMOTE_BASE}/z${level}/${tile.x}_${tile.y}.webp`}
                  alt=""
                  draggable={false}
                  loading="lazy"
                  decoding="async"
                  onError={handleTileError}
                  style={tileStyle(tile)}
                />
              ))}
              {local.map((tile) => (
                <img
                  key={`local-${level}-${tile.x}-${tile.y}`}
                  className="erlc-map__tile erlc-map__tile--local"
                  src={`/map/tiles/z${level}_${tile.x}_${tile.y}.webp`}
                  data-src={`/map/tiles/z${level}_${tile.x}_${tile.y}.webp`}
                  alt=""
                  draggable={false}
                  loading="eager"
                  decoding="async"
                  onError={handleTileError}
                  style={tileStyle(tile)}
                />
              ))}
            </div>
          ))}

          <div
            className="erlc-map__marker"
            style={{ left: HOME.x * scale, top: HOME.y * scale }}
            aria-hidden={!markerVisible}
          >
            <span className="erlc-map__pulse" />
            <span className="erlc-map__pin">
              <img src="/logo.png" alt="" draggable={false} />
            </span>
            <span className="erlc-map__label">
              <strong>La Mesa</strong>
              <small>Roma, civico 208</small>
            </span>
          </div>
        </div>

        <div className="erlc-map__badge">
          <span className="erlc-map__dot" />
          Liberty County · ER:LC
        </div>

        <div className="erlc-map__controls" onPointerDown={(event) => event.stopPropagation()}>
          <button
            type="button"
            onClick={() => (cityView ? zoomIntoCity() : changeZoom(zoom + 1))}
            disabled={!cityView && zoom >= MAX_ZOOM}
            aria-label="Ingrandisci mappa"
            title="Ingrandisci"
          >
            <Plus size={18} />
          </button>
          <button
            type="button"
            onClick={() => changeZoom(zoom - 1)}
            disabled={cityView || zoom <= MIN_ZOOM}
            aria-label="Riduci mappa"
            title="Riduci"
          >
            <Minus size={18} />
          </button>
          <button type="button" onClick={reset} aria-label="Centra su La Mesa" title="Torna a La Mesa">
            <LocateFixed size={18} />
          </button>
        </div>

        <div className="erlc-map__zoom" aria-live="polite">
          {cityView ? 'Città' : `Livello ${zoom - 3} / 4`}
        </div>

        <button
          type="button"
          className={`erlc-map__city${cityView ? ' is-active' : ''}`}
          onClick={goToCity}
          onPointerDown={(event) => event.stopPropagation()}
          aria-label="Vista sull'intera città"
          aria-pressed={cityView}
        >
          <MapIcon size={15} />
          Vista città
        </button>
      </div>

      <div className="erlc-map__footer">
        <p>
          Trascina per esplorare <strong>tutta Liberty County</strong> o premi <strong>Vista città</strong> per
          l’insieme. Il segnaposto indica La Mesa, in Roma, civico 208.
        </p>
        <a href="https://erlc-tools.com/" target="_blank" rel="noreferrer">
          Dati cartografici: ER:LC Tools · Police Roleplay Community
          <ExternalLink size={13} />
        </a>
      </div>
    </div>
  );
}
