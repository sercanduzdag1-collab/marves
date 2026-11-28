import { ImageResponse } from "next/og";
export const size = { width: 180, height: 180 };
export const contentType = "image/png";
export default function Icon() {
  return new ImageResponse(
    <div style={{ width: 180, height: 180, display: "flex", alignItems: "center", justifyContent: "center", background: "#ec1d24" }}>
      <div style={{ width: 116, height: 116, borderRadius: 116, border: "10px solid #000", background: "#ffd23f", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <div style={{ width: 38, height: 38, borderRadius: 38, background: "#000", display: "flex" }} />
      </div>
    </div>, size);
}
