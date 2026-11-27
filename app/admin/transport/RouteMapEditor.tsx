
"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import L from "leaflet";
import {
  MapContainer,
  TileLayer,
  Marker,
  Polyline,
  useMapEvents,
} from "react-leaflet";

export type RoutePoint = [number, number];

interface Props {
  points: RoutePoint[];
  setPoints: (points: RoutePoint[]) => void;

  setRouteGeometry: (points: RoutePoint[]) => void;
  initialGeometry?: RoutePoint[];

  // Індекси точок, від яких починаються прямі ділянки
  straightSegments?: number[];
  setStraightSegments?: (segments: number[]) => void;

  loop?: boolean;
  setLoop?: (value: boolean) => void;
}

const CENTER: RoutePoint = [49.4444, 32.0598];

const OSRM_URL = "https://router.project-osrm.org/route/v1/driving/";

function MapClickHandler({
  onAdd,
}: {
  onAdd: (point: RoutePoint) => void;
}) {
  useMapEvents({
    click(event) {
      onAdd([event.latlng.lat, event.latlng.lng]);
    },
  });

  return null;
}

function createPointIcon(isRed: boolean, number: number) {
  return L.divIcon({
    className: "",
    html: `
      <div style="
        width: 30px;
        height: 30px;
        border-radius: 50%;
        background: ${isRed ? "#e53935" : "#2563eb"};
        border: 3px solid white;
        box-shadow: 0 2px 8px rgba(0,0,0,.35);
        display: flex;
        align-items: center;
        justify-content: center;
        color: white;
        font-size: 12px;
        font-weight: 700;
      ">${number}</div>
    `,
    iconSize: [30, 30],
    iconAnchor: [15, 15],
  });
}

async function getOSRMRoute(
  from: RoutePoint,
  to: RoutePoint,
  signal: AbortSignal
): Promise<RoutePoint[]> {
  const coordinates = `${from[1]},${from[0]};${to[1]},${to[0]}`;

  const response = await fetch(
    `${OSRM_URL}${coordinates}?overview=full&geometries=geojson`,
    { signal }
  );

  if (!response.ok) {
    throw new Error("Не вдалося отримати маршрут від OSRM");
  }

  const data = await response.json();

  if (data.code !== "Ok" || !data.routes?.[0]?.geometry?.coordinates) {
    throw new Error("OSRM не зміг побудувати цю ділянку");
  }

  return data.routes[0].geometry.coordinates.map(
    ([lng, lat]: [number, number]) => [lat, lng] as RoutePoint
  );
}

function appendSegment(
  result: RoutePoint[],
  segment: RoutePoint[]
) {
  if (segment.length === 0) return;

  if (result.length === 0) {
    result.push(...segment);
  } else {
    result.push(...segment.slice(1));
  }
}

export default function RouteMapEditor({
  points,
  setPoints,
  setRouteGeometry,
  initialGeometry = [],
  straightSegments = [],
  setStraightSegments,
  loop = false,
  setLoop,
}: Props) {
  const [geometry, setGeometry] = useState<RoutePoint[]>(initialGeometry);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [distance, setDistance] = useState<number | null>(null);

  const requestId = useRef(0);

  const updateGeometry = (next: RoutePoint[]) => {
    setGeometry(next);
    setRouteGeometry(next);
  };

  // Побудова маршруту між усіма контрольними точками
  useEffect(() => {
    const currentRequest = ++requestId.current;
    const controller = new AbortController();

    async function buildRoute() {
      if (points.length === 0) {
        setGeometry(initialGeometry);
        setRouteGeometry(initialGeometry);
        setDistance(null);
        setLoading(false);
        setError("");
        return;
      }

      if (points.length === 1) {
        updateGeometry([]);
        setDistance(null);
        setLoading(false);
        setError("");
        return;
      }

      setLoading(true);
      setError("");

      try {
        const result: RoutePoint[] = [];
        let totalDistance = 0;

        // Звичайні ділянки між контрольними точками
        for (let i = 0; i < points.length - 1; i++) {
          if (controller.signal.aborted) return;

          const from = points[i];
          const to = points[i + 1];

          if (straightSegments.includes(i)) {
            // Пряма ділянка без OSRM
            appendSegment(result, [from, to]);

            const R = 6371000;
            const toRad = (v: number) => (v * Math.PI) / 180;

            const dLat = toRad(to[0] - from[0]);
            const dLng = toRad(to[1] - from[1]);

            const a =
              Math.sin(dLat / 2) ** 2 +
              Math.cos(toRad(from[0])) *
                Math.cos(toRad(to[0])) *
                Math.sin(dLng / 2) ** 2;

            totalDistance +=
              2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
          } else {
            const segment = await getOSRMRoute(
              from,
              to,
              controller.signal
            );

            appendSegment(result, segment);
          }
        }

        // Зациклення: остання точка -> перша точка
        if (loop && points.length >= 2) {
          if (controller.signal.aborted) return;

          const from = points[points.length - 1];
          const to = points[0];

          const closingSegment = await getOSRMRoute(
            from,
            to,
            controller.signal
          );

          appendSegment(result, closingSegment);
        }

        if (controller.signal.aborted) return;
        if (currentRequest !== requestId.current) return;

        updateGeometry(result);
        setDistance(totalDistance || null);
      } catch (err) {
        if (controller.signal.aborted) return;

        console.error(err);
        setError(
          err instanceof Error
            ? err.message
            : "Помилка побудови маршруту"
        );
      } finally {
        if (
          !controller.signal.aborted &&
          currentRequest === requestId.current
        ) {
          setLoading(false);
        }
      }
    }

    buildRoute();

    return () => {
      controller.abort();
    };
  }, [points, straightSegments, loop, initialGeometry]);

  const addPoint = (point: RoutePoint) => {
    setPoints([...points, point]);
  };

  const undoLastPoint = () => {
    if (points.length === 0) return;

    setPoints(points.slice(0, -1));

    if (setStraightSegments) {
      setStraightSegments(
        straightSegments.filter((index) => index < points.length - 2)
      );
    }
  };

  const removePoint = (index: number) => {
    const nextPoints = points.filter((_, i) => i !== index);

    const nextStraight = straightSegments
      .filter((segmentIndex) => {
        return segmentIndex !== index && segmentIndex !== index - 1;
      })
      .map((segmentIndex) =>
        segmentIndex > index ? segmentIndex - 1 : segmentIndex
      );

    setPoints(nextPoints);
    setStraightSegments?.(nextStraight);
  };

  const toggleStraight = (index: number) => {
    if (!setStraightSegments) return;

    const exists = straightSegments.includes(index);

    setStraightSegments(
      exists
        ? straightSegments.filter((item) => item !== index)
        : [...straightSegments, index]
    );
  };

  const clearRoute = () => {
    setPoints([]);
    setStraightSegments?.([]);
    updateGeometry([]);
    setDistance(null);
    setError("");
  };

  const exportJSON = () => {
    if (geometry.length === 0) return;

    const json = JSON.stringify(geometry, null, 2);
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");
    link.href = url;
    link.download = "route.json";
    link.click();

    URL.revokeObjectURL(url);
  };

  const copyGeometry = async () => {
    if (geometry.length === 0) return;

    await navigator.clipboard.writeText(
      JSON.stringify(geometry, null, 2)
    );
  };

  const redPointIndexes = useMemo(() => {
    const indexes = new Set<number>();

    straightSegments.forEach((index) => {
      indexes.add(index);
      indexes.add(index + 1);
    });

    return indexes;
  }, [straightSegments]);

  const linePositions = geometry.length > 0 ? geometry : [];

  return (
    <div className="space-y-4">
      <div className="h-[480px] overflow-hidden rounded-xl border border-gray-300">
        <MapContainer
          center={CENTER}
          zoom={13}
          className="h-full w-full"
          scrollWheelZoom
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />

          <MapClickHandler onAdd={addPoint} />

          {points.map((point, index) => (
            <Marker
              key={index}
              position={point}
              icon={createPointIcon(
                redPointIndexes.has(index),
                index + 1
              )}
              draggable
              eventHandlers={{
                dragend(event) {
                  const marker = event.target;
                  const position = marker.getLatLng();

                  const next = [...points];
                  next[index] = [position.lat, position.lng];

                  setPoints(next);
                },
              }}
            />
          ))}

          {linePositions.length > 1 && (
            <Polyline
              positions={linePositions}
              pathOptions={{
                color: "#2563eb",
                weight: 5,
                opacity: 0.9,
              }}
            />
          )}

          {points.length > 1 &&
            straightSegments.map((index) => (
              <Polyline
                key={`straight-${index}`}
                positions={[points[index], points[index + 1]]}
                pathOptions={{
                  color: "#e53935",
                  weight: 6,
                  opacity: 1,
                }}
              />
            ))}
        </MapContainer>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={undoLastPoint}
          disabled={points.length === 0}
          className="rounded-lg border px-3 py-2 text-sm disabled:opacity-40"
        >
          Скасувати останню точку
        </button>

        <button
          type="button"
          onClick={clearRoute}
          className="rounded-lg border border-red-300 px-3 py-2 text-sm text-red-600"
        >
          Очистити маршрут
        </button>

        <button
          type="button"
          onClick={exportJSON}
          disabled={geometry.length === 0}
          className="rounded-lg border px-3 py-2 text-sm disabled:opacity-40"
        >
          Експорт JSON
        </button>

        <button
          type="button"
          onClick={copyGeometry}
          disabled={geometry.length === 0}
          className="rounded-lg border px-3 py-2 text-sm disabled:opacity-40"
        >
          Копіювати координати
        </button>
      </div>

      <label className="flex items-center gap-3 rounded-lg border p-3">
        <input
          type="checkbox"
          checked={loop}
          onChange={(event) => setLoop?.(event.target.checked)}
          className="h-4 w-4"
        />
        <span className="text-sm font-medium">
          Зациклити маршрут (остання точка → перша)
        </span>
      </label>

      <div className="rounded-xl border p-3">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="font-semibold">
            Контрольні точки ({points.length})
          </h3>

          {loading && (
            <span className="text-sm text-blue-600">
              Будую маршрут...
            </span>
          )}
        </div>

        {points.length === 0 && (
          <p className="text-sm text-gray-500">
            Натискай на карту, щоб додавати контрольні точки.
          </p>
        )}

        <div className="space-y-2">
          {points.map((point, index) => (
            <div
              key={index}
              className="flex flex-wrap items-center gap-2 rounded-lg bg-gray-50 p-2"
            >
              <span
                className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold text-white ${
                  redPointIndexes.has(index)
                    ? "bg-red-500"
                    : "bg-blue-600"
                }`}
              >
                {index + 1}
              </span>

              <span className="min-w-0 flex-1 text-xs text-gray-600">
                {point[0].toFixed(6)}, {point[1].toFixed(6)}
              </span>

              {index < points.length - 1 && (
                <button
                  type="button"
                  onClick={() => toggleStraight(index)}
                  className={`rounded-md px-2 py-1 text-xs ${
                    straightSegments.includes(index)
                      ? "bg-red-100 text-red-700"
                      : "bg-blue-100 text-blue-700"
                  }`}
                >
                  {straightSegments.includes(index)
                    ? "Пряма ділянка"
                    : "Зробити прямою"}
                </button>
              )}

              <button
                type="button"
                onClick={() => removePoint(index)}
                className="rounded-md px-2 py-1 text-xs text-red-600 hover:bg-red-100"
              >
                Видалити
              </button>
            </div>
          ))}
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="flex flex-wrap gap-4 text-sm text-gray-600">
        <span>
          Контрольних точок: <b>{points.length}</b>
        </span>
        <span>
          Координат геометрії: <b>{geometry.length}</b>
        </span>
        <span>
          Прямих ділянок: <b>{straightSegments.length}</b>
        </span>
        {distance !== null && (
          <span>
            Прямі ділянки: <b>{(distance / 1000).toFixed(2)} км</b>
          </span>
        )}
      </div>
    </div>
  );
}
