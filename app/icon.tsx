import { ImageResponse } from "next/og";
export const size = { width: 512, height: 512 };
export const contentType = "image/png";
export default function Icon() {
  return new ImageResponse(
    <div style={{ width: 512, height: 512, display: "flex", alignItems: "center", justifyContent: "center", background: "#ec1d24" }}>
      <div style={{ width: 330, height: 330, borderRadius: 330, border: "26px solid #000", background: "#ffd23f", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <div style={{ width: 110, height: 110, borderRadius: 110, background: "#000", display: "flex" }} />
      </div>
    </div>, size);
}
