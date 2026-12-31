import { ImageResponse } from "next/og";

export const alt = "LifeVerage Finance Toolkit Hub";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 72, background: "#0D1117", color: "#fff" }}>
        <div style={{ display: "flex", alignItems: "center", fontSize: 40, fontWeight: 700 }}>
          <svg width="56" height="64" viewBox="172 62 538 613">
            <path fill="#fff" d="M172 325l73 112v165h113l44 73H172z" />
            <path fill="#fff" d="M172 262h88l187 278 128-203h-78l43-75h170L447 675z" />
            <path fill="#C9A65B" d="M400 62l105 170h-68v231l-75-105V232h-67z" />
          </svg>
          <span style={{ marginLeft: 20 }}>LifeVerage</span>
        </div>
        <div style={{ display: "flex", fontSize: 84, fontWeight: 700, lineHeight: 1.08, maxWidth: 940 }}>Take Control of Your Financial Future.</div>
        <div style={{ display: "flex", fontSize: 32, color: "#A5ADBA", borderTop: "2px solid #C9A65B", paddingTop: 28 }}>Free toolkits and calculators for everyday money decisions</div>
      </div>
    ),
    size,
  );
}
