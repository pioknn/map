// // npm install maplibre-gl 이용해서 먼저 설치

// import { useEffect, useRef, useState } from "react";
// import { Map, GeolocateControl, setWorkerUrl } from "maplibre-gl";
// import { mask } from "@turf/mask";
// import workerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url";
// import "maplibre-gl/dist/maplibre-gl.css";

// setWorkerUrl(workerUrl);

// const emptyData = () => ({
//   type: "FeatureCollection",
//   features: [],
// });

// // 두 좌표 사이의 거리 계산 (미터)
// function getDistance(a, b) {
//   const R = 6371000;
//   const rad = (v) => (v * Math.PI) / 180;

//   const dLat = rad(b[1] - a[1]);
//   const dLon = rad(b[0] - a[0]);

//   const h =
//     Math.sin(dLat / 2) ** 2 +
//     Math.cos(rad(a[1])) *
//       Math.cos(rad(b[1])) *
//       Math.sin(dLon / 2) ** 2;

//   return 2 * R * Math.asin(Math.sqrt(h));
// }

// function App() {
//   const mapContainer = useRef(null);
//   const mapRef = useRef(null);

//   const pointsRef = useRef([]);
//   const watchRef = useRef(null);
//   const demoTimerRef = useRef(null);
//   const modeRef = useRef("idle");
//   const lastTimeRef = useRef(null);

//   const [ready, setReady] = useState(false);
//   const [mode, setMode] = useState("idle");
//   const [distance, setDistance] = useState(0);
//   const [status, setStatus] = useState("탐험 준비 완료");

//   // 지도에 좌표 추가
//   function addPoint(point) {
//     const previous = pointsRef.current.at(-1);

//     if (previous) {
//       const meters = getDistance(previous, point);
//       setDistance((old) => old + meters);
//     }

//     pointsRef.current.push(point);

//     const map = mapRef.current;
//     if (!map) return;

//     // 현재 위치 표시
//     map.getSource("trip-location")?.setData({
//       type: "Feature",
//       properties: {},
//       geometry: {
//         type: "Point",
//         coordinates: point,
//       },
//     });

//     // 이동 경로 표시
//     if (pointsRef.current.length >= 2) {
//       map.getSource("trip-route")?.setData({
//         type: "Feature",
//         properties: {},
//         geometry: {
//           type: "LineString",
//           coordinates: [...pointsRef.current],
//         },
//       });
//     }
//   }

//   // 기존 경로 초기화
//   function resetTrip() {
//     pointsRef.current = [];
//     lastTimeRef.current = null;
//     setDistance(0);

//     mapRef.current
//       ?.getSource("trip-route")
//       ?.setData(emptyData());

//     mapRef.current
//       ?.getSource("trip-location")
//       ?.setData(emptyData());
//   }

//   // 가상 이동 애니메이션
//   function simulateMovement(destination) {
//     if (demoTimerRef.current !== null) return;

//     const start = pointsRef.current.at(-1);
//     if (!start) return;

//     const meters = getDistance(start, destination);

//     if (meters < 1) {
//       setStatus("조금 더 먼 위치를 클릭하세요.");
//       return;
//     }

//     // 이동할 구간을 여러 단계로 분할
//     const steps = Math.max(
//       15,
//       Math.min(80, Math.ceil(meters / 8))
//     );

//     let step = 0;
//     setStatus("가상 탐험가 이동 중...");

//     demoTimerRef.current = window.setInterval(() => {
//       if (modeRef.current !== "demo") {
//         clearInterval(demoTimerRef.current);
//         demoTimerRef.current = null;
//         return;
//       }

//       step++;
//       const ratio = step / steps;

//       const point = [
//         start[0] + (destination[0] - start[0]) * ratio,
//         start[1] + (destination[1] - start[1]) * ratio,
//       ];

//       addPoint(point);

//       if (step >= steps) {
//         clearInterval(demoTimerRef.current);
//         demoTimerRef.current = null;
//         setStatus("도착! 다음 목적지를 클릭하세요.");
//       }
//     }, 60);
//   }

//   // 지도 실행
//   useEffect(() => {
//     let cancelled = false;

//     const map = new Map({
//       container: mapContainer.current,
//       style: "https://tiles.openfreemap.org/styles/liberty",
//       center: [126.98, 37.585],
//       zoom: 12,
//     });

//     mapRef.current = map;

//     // 실제 GPS 버튼 유지
//     map.addControl(
//       new GeolocateControl({
//         positionOptions: {
//           enableHighAccuracy: true,
//           timeout: 10000,
//         },
//         trackUserLocation: true,
//         showUserLocation: true,
//         showAccuracyCircle: true,
//       }),
//       "top-right"
//     );

//     map.on("load", async () => {
//       if (cancelled) return;

//       // 이동 경로
//       map.addSource("trip-route", {
//         type: "geojson",
//         data: emptyData(),
//       });

//       map.addLayer({
//         id: "trip-line",
//         type: "line",
//         source: "trip-route",
//         layout: {
//           "line-join": "round",
//           "line-cap": "round",
//         },
//         paint: {
//           "line-color": "#38D9C0",
//           "line-width": 5,
//         },
//       });

//       // 탐험가 위치
//       map.addSource("trip-location", {
//         type: "geojson",
//         data: emptyData(),
//       });

//       map.addLayer({
//         id: "trip-point",
//         type: "circle",
//         source: "trip-location",
//         paint: {
//           "circle-radius": 8,
//           "circle-color": "#38D9C0",
//           "circle-stroke-color": "#FFFFFF",
//           "circle-stroke-width": 3,
//         },
//       });

//       // 지도 클릭으로 가상 이동
//       map.on("click", (event) => {
//         if (modeRef.current !== "demo") return;
//         if (demoTimerRef.current !== null) return;

//         // 클릭한 곳의 좌표를 자동으로 얻음
//         const point = [
//           event.lngLat.lng,
//           event.lngLat.lat,
//         ];

//         // 첫 클릭은 출발점
//         if (pointsRef.current.length === 0) {
//           addPoint(point);
//           setStatus("출발점 설정! 목적지를 클릭하세요.");
//           return;
//         }

//         // 다음 클릭은 목적지
//         simulateMovement(point);
//       });

//       setReady(true);

//       // 기존 종로구 경계와 Fog of War
//       try {
//         const response = await fetch(
//           "https://raw.githubusercontent.com/southkorea/seoul-maps/master/juso/2015/json/seoul_municipalities_geo.json"
//         );

//         if (!response.ok) {
//           throw new Error("경계 데이터 요청 실패");
//         }

//         const data = await response.json();

//         const jongno = data.features.find((feature) =>
//           Object.values(feature.properties ?? {}).some(
//             (value) =>
//               String(value) === "11110" ||
//               String(value).includes("종로구")
//           )
//         );

//         if (!jongno) {
//           throw new Error("종로구를 찾지 못했습니다.");
//         }

//         if (cancelled) return;

//         map.addSource("jongno", {
//           type: "geojson",
//           data: jongno,
//         });

//         map.addSource("fog", {
//           type: "geojson",
//           data: mask(jongno),
//         });

//         map.addLayer({
//           id: "jongno-fill",
//           type: "fill",
//           source: "jongno",
//           paint: {
//             "fill-color": "#38D9C0",
//             "fill-opacity": 0.05,
//           },
//         }, "trip-line");

//         map.addLayer({
//           id: "fog-layer",
//           type: "fill",
//           source: "fog",
//           paint: {
//             "fill-color": "#07111B",
//             "fill-opacity": 0.85,
//           },
//         }, "trip-line");

//         map.addLayer({
//           id: "jongno-border",
//           type: "line",
//           source: "jongno",
//           paint: {
//             "line-color": "#38D9C0",
//             "line-width": 3,
//           },
//         }, "trip-line");

//       } catch (error) {
//         if (!cancelled) {
//           console.error("경계 로딩 오류:", error);
//         }
//       }
//     });

//     return () => {
//       cancelled = true;

//       if (watchRef.current !== null) {
//         navigator.geolocation.clearWatch(watchRef.current);
//         watchRef.current = null;
//       }

//       if (demoTimerRef.current !== null) {
//         clearInterval(demoTimerRef.current);
//         demoTimerRef.current = null;
//       }

//       modeRef.current = "idle";
//       mapRef.current = null;
//       map.remove();
//     };
//   }, []);

//   // 가상 탐험 시작
//   function startDemo() {
//     if (!ready || modeRef.current !== "idle") return;

//     resetTrip();
//     modeRef.current = "demo";
//     setMode("demo");
//     setStatus("지도에서 출발점을 클릭하세요.");
//   }

//   // 실제 GPS 탐험 시작
//   function startGPS() {
//     if (!ready || modeRef.current !== "idle") return;

//     if (!navigator.geolocation) {
//       setStatus("GPS를 지원하지 않는 브라우저입니다.");
//       return;
//     }

//     resetTrip();
//     modeRef.current = "gps";
//     setMode("gps");
//     setStatus("GPS 위치 확인 중...");

//     watchRef.current = navigator.geolocation.watchPosition(
//       (position) => {
//         if (modeRef.current !== "gps") return;

//         const { longitude, latitude, accuracy } = position.coords;

//         if (accuracy > 100) {
//           setStatus("GPS 정확도 부족");
//           return;
//         }

//         const point = [longitude, latitude];
//         const previous = pointsRef.current.at(-1);

//         if (previous) {
//           const meters = getDistance(previous, point);

//           if (meters < 8) return;

//           const seconds = Math.max(
//             1,
//             (position.timestamp - lastTimeRef.current) / 1000
//           );

//           if (meters / seconds > 50) return;
//         }

//         const first = pointsRef.current.length === 0;

//         addPoint(point);
//         lastTimeRef.current = position.timestamp;

//         if (first) {
//           mapRef.current?.flyTo({
//             center: point,
//             zoom: 16,
//           });
//         }

//         setStatus("실제 GPS 탐험 중");
//       },
//       (error) => {
//         if (modeRef.current !== "gps") return;

//         if (error.code === 3) {
//           setStatus("GPS 응답 지연 · 다시 수신하는 중");
//           return;
//         }

//         if (watchRef.current !== null) {
//           navigator.geolocation.clearWatch(watchRef.current);
//           watchRef.current = null;
//         }

//         modeRef.current = "idle";
//         setMode("idle");

//         setStatus(
//           error.code === 1
//             ? "위치 권한을 허용해 주세요."
//             : "GPS 위치를 가져오지 못했습니다."
//         );
//       },
//       {
//         enableHighAccuracy: true,
//         maximumAge: 0,
//         timeout: 15000,
//       }
//     );
//   }

//   // 탐험 종료
//   function stopTracking() {
//     if (watchRef.current !== null) {
//       navigator.geolocation.clearWatch(watchRef.current);
//       watchRef.current = null;
//     }

//     if (demoTimerRef.current !== null) {
//       clearInterval(demoTimerRef.current);
//       demoTimerRef.current = null;
//     }

//     modeRef.current = "idle";
//     setMode("idle");
//     setStatus("탐험 종료 · 경로는 화면에 유지됩니다.");
//   }

//   return (
//     <div style={{ position: "fixed", inset: 0 }}>
//       <div
//         ref={mapContainer}
//         style={{ position: "absolute", inset: 0 }}
//       />

//       <div
//         style={{
//           position: "absolute",
//           top: 16,
//           left: 16,
//           zIndex: 10,
//           width: 250,
//           padding: 16,
//           borderRadius: 12,
//           background: "#102334",
//           color: "#FFFFFF",
//           boxShadow: "0 4px 15px #0006",
//         }}
//       >
//         <h3 style={{ margin: "0 0 12px" }}>
//           UNFOG 탐험
//         </h3>

//         <p style={{ fontSize: 13 }}>
//           {status}
//         </p>

//         <h2 style={{ color: "#38D9C0" }}>
//           {distance.toFixed(0)} m
//         </h2>

//         {mode === "idle" ? (
//           <>
//             <button
//               onClick={startDemo}
//               disabled={!ready}
//               style={{
//                 width: "100%",
//                 padding: 12,
//                 marginBottom: 8,
//                 background: "#38D9C0",
//                 color: "#102334",
//                 border: "none",
//                 borderRadius: 8,
//                 cursor: "pointer",
//               }}
//             >
//               🧪 가상 탐험 시작
//             </button>

//             <button
//               onClick={startGPS}
//               disabled={!ready}
//               style={{
//                 width: "100%",
//                 padding: 12,
//                 borderRadius: 8,
//                 cursor: "pointer",
//               }}
//             >
//               📍 실제 GPS 탐험
//             </button>
//           </>
//         ) : (
//           <button
//             onClick={stopTracking}
//             style={{
//               width: "100%",
//               padding: 12,
//               borderRadius: 8,
//               cursor: "pointer",
//             }}
//           >
//             탐험 종료
//           </button>
//         )}

//         <p style={{
//           fontSize: 11,
//           color: "#AFC6D0",
//           marginBottom: 0,
//         }}>
//           {mode === "demo"
//             ? "테스트 모드 · 실제 탐험 기록에 저장되지 않습니다."
//             : "현재 이동 경로는 새로고침 시 사라집니다."}
//         </p>
//       </div>
//     </div>
//   );
// }

// export default App;
