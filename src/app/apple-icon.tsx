import { ImageResponse } from "next/og";

export const size = {
  width: 180,
  height: 180,
};
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "linear-gradient(135deg, #0f172a 0%, #020617 100%)",
          borderRadius: 40,
          border: "4px solid #6366f1",
          position: "relative",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: 72,
            fontWeight: 900,
            fontFamily: "monospace",
            color: "#ffffff",
            background: "linear-gradient(135deg, #818cf8 0%, #38bdf8 50%, #34d399 100%)",
            backgroundClip: "text",
            WebkitBackgroundClip: "text",
            letterSpacing: "-2px",
          }}
        >
          DL
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}
