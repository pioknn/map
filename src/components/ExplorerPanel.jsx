function ExplorerPanel({
  mode,
  ready,
  status,
  distance,
  onStartDemo,
  onStartGPS,
  onStop,
}) {
  return (
    <div
      style={{
        position: "absolute",
        top: 16,
        left: 16,
        zIndex: 10,
        width: 250,
        padding: 16,
        borderRadius: 12,
        background: "#102334",
        color: "#FFFFFF",
        boxShadow: "0 4px 15px #0006",
      }}
    >
      <h3 style={{ margin: "0 0 12px" }}>
        UNFOG 탐험
      </h3>

      <p style={{ fontSize: 13 }}>
        {status}
      </p>

      <h2 style={{ color: "#38D9C0" }}>
        {distance.toFixed(0)} m
      </h2>

      {mode === "idle" ? (
        <>
          <button
            onClick={onStartDemo}
            disabled={!ready}
            style={{
              width: "100%",
              padding: 12,
              marginBottom: 8,
              background: "#38D9C0",
              color: "#102334",
              border: "none",
              borderRadius: 8,
              cursor: "pointer",
            }}
          >
            🧪 가상 탐험 시작
          </button>

          <button
            onClick={onStartGPS}
            disabled={!ready}
            style={{
              width: "100%",
              padding: 12,
              borderRadius: 8,
              cursor: "pointer",
            }}
          >
            📍 실제 GPS 탐험
          </button>
        </>
      ) : (
        <button
          onClick={onStop}
          style={{
            width: "100%",
            padding: 12,
            borderRadius: 8,
            cursor: "pointer",
          }}
        >
          탐험 종료
        </button>
      )}

      <p
        style={{
          fontSize: 11,
          color: "#AFC6D0",
          marginBottom: 0,
        }}
      >
        {mode === "demo"
          ? "테스트 모드 · 실제 탐험 기록에 저장되지 않습니다."
          : "현재 이동 경로는 새로고침 시 사라집니다."}
      </p>
    </div>
  );
}

export default ExplorerPanel;
