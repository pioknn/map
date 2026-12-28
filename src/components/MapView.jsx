
import { useEffect, useRef } from "react";
import {
  Map,
  GeolocateControl,
  setWorkerUrl,
} from "maplibre-gl";

import { mask } from "@turf/mask";

import workerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url";
import "maplibre-gl/dist/maplibre-gl.css";

setWorkerUrl(workerUrl);

// ========================================
// 1. 기본 지도 데이터
// ========================================

const emptyData = () => ({
  type: "FeatureCollection",
  features: [],
});

// ========================================
// 2. 종로구 주요 관광지 목록
// 좌표 순서: [경도, 위도]
// ========================================

const LANDMARKS = [
  { name: "경복궁", coordinates: [126.9768, 37.5799] },
  { name: "창덕궁", coordinates: [126.99093, 37.58256] },
  { name: "창경궁", coordinates: [126.99502, 37.58062] },
  { name: "종묘", coordinates: [126.99361, 37.57472] },
  { name: "광화문", coordinates: [126.97702, 37.57604] },
  { name: "광화문광장", coordinates: [126.9767, 37.5728] },
  { name: "청와대", coordinates: [126.9749, 37.5867] },
  { name: "북촌한옥마을", coordinates: [126.9836, 37.5831] },
];

// 관광지 목록을 GeoJSON으로 변환
function createLandmarkData() {
  return {
    type: "FeatureCollection",
    features: LANDMARKS.map((landmark) => ({
      type: "Feature",
      properties: {
        name: landmark.name,
      },
      geometry: {
        type: "Point",
        coordinates: landmark.coordinates,
      },
    })),
  };
}

// ========================================
// 3. 지도 글자 간소화
// ========================================

function simplifyMapLabels(map) {
  const layers = map.getStyle().layers;

  layers.forEach((layer) => {
    if (layer.type !== "symbol") return;

    const sourceLayer = layer["source-layer"];

    // 동네, 도시, 지역 이름 유지
    if (sourceLayer === "place") return;

    // 역명, 도로명, 상점명 등 숨김
    map.setLayoutProperty(
      layer.id,
      "visibility",
      "none"
    );
  });
}

// ========================================
// 4. 관광지 전용 레이어 생성
// ========================================

function addLandmarkLayers(map) {
  map.addSource("unfog-landmarks", {
    type: "geojson",
    data: createLandmarkData(),
  });

  // 관광지 위치 표시
  map.addLayer({
    id: "unfog-landmark-points",
    type: "circle",
    source: "unfog-landmarks",
    minzoom: 12,
    paint: {
      "circle-radius": 4,
      "circle-color": "#D6A94B",
      "circle-stroke-color": "#FFFFFF",
      "circle-stroke-width": 1.5,
    },
  }, "trip-line");

  // 관광지 이름 표시
  map.addLayer({
    id: "unfog-landmark-labels",
    type: "symbol",
    source: "unfog-landmarks",
    minzoom: 12,
    layout: {
      "text-field": ["get", "name"],
      "text-font": ["Noto Sans Regular"],
      "text-size": [
        "interpolate",
        ["linear"],
        ["zoom"],
        12, 11,
        16, 15,
      ],
      "text-anchor": "top",
      "text-offset": [0, 0.7],
      "text-max-width": 10,
      "text-allow-overlap": false,
      "text-optional": false,
    },
    paint: {
      "text-color": "#966719",
      "text-halo-color": "#FFFFFF",
      "text-halo-width": 2,
    },
  }, "trip-line");
}

// ========================================
// 5. MapView 컴포넌트
// ========================================

function MapView({ onMapReady, onMapClick }) {
  const containerRef = useRef(null);
  const readyCallback = useRef(onMapReady);
  const clickCallback = useRef(onMapClick);

  // 부모 함수의 최신 상태 유지
  useEffect(() => {
    readyCallback.current = onMapReady;
  }, [onMapReady]);

  useEffect(() => {
    clickCallback.current = onMapClick;
  }, [onMapClick]);

  // ========================================
  // 6. 지도 생성
  // ========================================

  useEffect(() => {
    let cancelled = false;

    const map = new Map({
      container: containerRef.current,
      style: "https://tiles.openfreemap.org/styles/liberty",
      center: [126.98, 37.585],
      zoom: 12,
    });

    // ====================================
    // 7. GPS 현재 위치 버튼
    // ====================================

    map.addControl(
      new GeolocateControl({
        positionOptions: {
          enableHighAccuracy: true,
          timeout: 10000,
        },
        trackUserLocation: true,
        showUserLocation: true,
        showAccuracyCircle: true,
      }),
      "top-right"
    );

    // ====================================
    // 8. 지도 클릭 이벤트
    // ====================================

    map.on("click", (event) => {
      const point = [
        event.lngLat.lng,
        event.lngLat.lat,
      ];

      clickCallback.current?.(point);
    });

    // ====================================
    // 9. 지도 로딩 완료
    // ====================================

    map.on("load", async () => {
      if (cancelled) return;

      // 기존 지도 글자 간소화
      simplifyMapLabels(map);

      // ==================================
      // 10. 이동 경로 레이어
      // ==================================

      map.addSource("trip-route", {
        type: "geojson",
        data: emptyData(),
      });

      map.addLayer({
        id: "trip-line",
        type: "line",
        source: "trip-route",
        layout: {
          "line-join": "round",
          "line-cap": "round",
        },
        paint: {
          "line-color": "#38D9C0",
          "line-width": 5,
        },
      });

      // ==================================
      // 11. 탐험가 현재 위치 레이어
      // ==================================

      map.addSource("trip-location", {
        type: "geojson",
        data: emptyData(),
      });

      map.addLayer({
        id: "trip-point",
        type: "circle",
        source: "trip-location",
        paint: {
          "circle-radius": 8,
          "circle-color": "#38D9C0",
          "circle-stroke-color": "#FFFFFF",
          "circle-stroke-width": 3,
        },
      });

      // App.jsx에 지도 준비 완료 전달
      readyCallback.current?.(map);

      // ==================================
      // 12. 종로구 경계 + Fog of War
      // ==================================

      try {
        const response = await fetch(
          "https://raw.githubusercontent.com/southkorea/seoul-maps/master/juso/2015/json/seoul_municipalities_geo.json"
        );

        if (!response.ok) {
          throw new Error("경계 데이터 요청 실패");
        }

        const data = await response.json();

        const jongno = data.features.find((feature) =>
          Object.values(feature.properties ?? {}).some(
            (value) =>
              String(value) === "11110" ||
              String(value).includes("종로구")
          )
        );

        if (!jongno) {
          throw new Error("종로구를 찾지 못했습니다.");
        }

        if (cancelled) return;

        // 종로구 경계 데이터
        map.addSource("jongno", {
          type: "geojson",
          data: jongno,
        });

        // 종로구 외부 암전 데이터
        map.addSource("fog", {
          type: "geojson",
          data: mask(jongno),
        });

        // ==================================
        // 13. 종로구 내부
        // ==================================

        map.addLayer({
          id: "jongno-fill",
          type: "fill",
          source: "jongno",
          paint: {
            "fill-color": "#38D9C0",
            "fill-opacity": 0.05,
          },
        }, "trip-line");

        // ==================================
        // 14. 종로구 외부 암전
        // ==================================

        map.addLayer({
          id: "fog-layer",
          type: "fill",
          source: "fog",
          paint: {
            "fill-color": "#07111B",
            "fill-opacity": 0.85,
          },
        }, "trip-line");

        // ==================================
        // 15. 종로구 경계선
        // ==================================

        map.addLayer({
          id: "jongno-border",
          type: "line",
          source: "jongno",
          paint: {
            "line-color": "#38D9C0",
            "line-width": 3,
          },
        }, "trip-line");

        // ==================================
        // 16. 주요 관광지 표시
        // ==================================

        addLandmarkLayers(map);

      } catch (error) {
        if (!cancelled) {
          console.error("지도 데이터 오류:", error);
        }
      }
    });

    // ====================================
    // 17. 지도 종료 시 정리
    // ====================================

    return () => {
      cancelled = true;
      map.remove();
      readyCallback.current?.(null);
    };
  }, []);

  // ========================================
  // 18. 지도 화면 출력
  // ========================================

  return (
    <div
      ref={containerRef}
      style={{
        position: "absolute",
        inset: 0,
      }}
    />
  );
}

export default MapView;
