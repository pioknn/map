
import { useEffect, useRef, useState } from "react";
import MapView from "./components/MapView";
import ExplorerPanel from "./components/ExplorerPanel";

// 비어 있는 지도 데이터
const emptyData = () => ({
  type: "FeatureCollection",
  features: [],
});

// 두 좌표 사이 거리 계산
function getDistance(a, b) {
  const R = 6371000;
  const rad = (v) => (v * Math.PI) / 180;

  const dLat = rad(b[1] - a[1]);
  const dLon = rad(b[0] - a[0]);

  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(rad(a[1])) *
      Math.cos(rad(b[1])) *
      Math.sin(dLon / 2) ** 2;

  return 2 * R * Math.asin(Math.sqrt(h));
}

function App() {
  // 지도 및 탐험 데이터
  const mapRef = useRef(null);
  const pointsRef = useRef([]);
  const watchRef = useRef(null);
  const demoTimerRef = useRef(null);
  const modeRef = useRef("idle");
  const lastTimeRef = useRef(null);

  const [ready, setReady] = useState(false);
  const [mode, setMode] = useState("idle");
  const [distance, setDistance] = useState(0);
  const [status, setStatus] = useState("탐험 준비 완료");

  // 1. 지도 준비 상태 전달받기
  function handleMapReady(map) {
    mapRef.current = map;
    setReady(Boolean(map));
  }

  // 2. 좌표 추가 및 경로 업데이트
  function addPoint(point) {
    const previous = pointsRef.current.at(-1);

    if (previous) {
      const meters = getDistance(previous, point);
      setDistance((old) => old + meters);
    }

    pointsRef.current.push(point);

    const map = mapRef.current;
    if (!map) return;

    // 현재 탐험가 위치
    map.getSource("trip-location")?.setData({
      type: "Feature",
      properties: {},
      geometry: {
        type: "Point",
        coordinates: point,
      },
    });

    // 이동 경로
    if (pointsRef.current.length >= 2) {
      map.getSource("trip-route")?.setData({
        type: "Feature",
        properties: {},
        geometry: {
          type: "LineString",
          coordinates: [...pointsRef.current],
        },
      });
    }
  }

  // 3. 탐험 기록 초기화
  function resetTrip() {
    pointsRef.current = [];
    lastTimeRef.current = null;
    setDistance(0);

    mapRef.current
      ?.getSource("trip-route")
      ?.setData(emptyData());

    mapRef.current
      ?.getSource("trip-location")
      ?.setData(emptyData());
  }

  // 4. 가상 이동 애니메이션
  function simulateMovement(destination) {
    if (demoTimerRef.current !== null) return;

    const start = pointsRef.current.at(-1);
    if (!start) return;

    const meters = getDistance(start, destination);

    if (meters < 1) {
      setStatus("조금 더 먼 위치를 클릭하세요.");
      return;
    }

    const steps = Math.max(
      15,
      Math.min(80, Math.ceil(meters / 8))
    );

    let step = 0;
    setStatus("가상 탐험가 이동 중...");

    demoTimerRef.current = window.setInterval(() => {
      if (modeRef.current !== "demo") {
        clearInterval(demoTimerRef.current);
        demoTimerRef.current = null;
        return;
      }

      step++;
      const ratio = step / steps;

      const point = [
        start[0] + (destination[0] - start[0]) * ratio,
        start[1] + (destination[1] - start[1]) * ratio,
      ];

      addPoint(point);

      if (step >= steps) {
        clearInterval(demoTimerRef.current);
        demoTimerRef.current = null;
        setStatus("도착! 다음 목적지를 클릭하세요.");
      }
    }, 60);
  }

  // 5. 지도 클릭 처리
  function handleMapClick(point) {
    if (modeRef.current !== "demo") return;
    if (demoTimerRef.current !== null) return;

    if (pointsRef.current.length === 0) {
      addPoint(point);
      setStatus("출발점 설정! 목적지를 클릭하세요.");
      return;
    }

    simulateMovement(point);
  }

  // 6. 가상 탐험 시작
  function startDemo() {
    if (!ready || modeRef.current !== "idle") return;

    resetTrip();
    modeRef.current = "demo";
    setMode("demo");
    setStatus("지도에서 출발점을 클릭하세요.");
  }

  // 7. 실제 GPS 탐험 시작
  function startGPS() {
    if (!ready || modeRef.current !== "idle") return;

    if (!navigator.geolocation) {
      setStatus("GPS를 지원하지 않는 브라우저입니다.");
      return;
    }

    resetTrip();

    modeRef.current = "gps";
    setMode("gps");
    setStatus("GPS 위치 확인 중...");

    watchRef.current = navigator.geolocation.watchPosition(
      (position) => {
        if (modeRef.current !== "gps") return;

        const { longitude, latitude, accuracy } = position.coords;

        if (accuracy > 100) {
          setStatus("GPS 정확도 부족");
          return;
        }

        const point = [longitude, latitude];
        const previous = pointsRef.current.at(-1);

        if (previous) {
          const meters = getDistance(previous, point);

          if (meters < 8) return;

          const seconds = Math.max(
            1,
            (position.timestamp - lastTimeRef.current) / 1000
          );

          if (meters / seconds > 50) return;
        }

        const first = pointsRef.current.length === 0;

        addPoint(point);
        lastTimeRef.current = position.timestamp;

        if (first) {
          mapRef.current?.flyTo({
            center: point,
            zoom: 16,
          });
        }

        setStatus("실제 GPS 탐험 중");
      },

      (error) => {
        if (modeRef.current !== "gps") return;

        if (error.code === 3) {
          setStatus("GPS 응답 지연 · 다시 수신하는 중");
          return;
        }

        if (watchRef.current !== null) {
          navigator.geolocation.clearWatch(watchRef.current);
          watchRef.current = null;
        }

        modeRef.current = "idle";
        setMode("idle");

        setStatus(
          error.code === 1
            ? "위치 권한을 허용해 주세요."
            : "GPS 위치를 가져오지 못했습니다."
        );
      },

      {
        enableHighAccuracy: true,
        maximumAge: 0,
        timeout: 15000,
      }
    );
  }

  // 8. 탐험 종료
  function stopTracking() {
    if (watchRef.current !== null) {
      navigator.geolocation.clearWatch(watchRef.current);
      watchRef.current = null;
    }

    if (demoTimerRef.current !== null) {
      clearInterval(demoTimerRef.current);
      demoTimerRef.current = null;
    }

    modeRef.current = "idle";
    setMode("idle");
    setStatus("탐험 종료 · 경로는 화면에 유지됩니다.");
  }

  // 화면 종료 시 GPS와 타이머 정리
  useEffect(() => {
    return () => {
      if (watchRef.current !== null) {
        navigator.geolocation.clearWatch(watchRef.current);
        watchRef.current = null;
      }

      if (demoTimerRef.current !== null) {
        clearInterval(demoTimerRef.current);
        demoTimerRef.current = null;
      }
    };
  }, []);

  // 9. 화면 구성
  return (
    <div style={{ position: "fixed", inset: 0 }}>
      <MapView
        onMapReady={handleMapReady}
        onMapClick={handleMapClick}
      />

      <ExplorerPanel
        mode={mode}
        ready={ready}
        status={status}
        distance={distance}
        onStartDemo={startDemo}
        onStartGPS={startGPS}
        onStop={stopTracking}
      />
    </div>
  );
}

export default App;
