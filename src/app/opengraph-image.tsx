import { ImageResponse } from "next/og";

import { CURRENT_MARKET } from "@/features/listings/market";

export const alt = `Ruvo — Reviewed rentals in ${CURRENT_MARKET}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** The card a forwarded Ruvo link shows. Colours match globals.css. */
export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          background: "#fff",
          color: "#17201c",
          display: "flex",
          flexDirection: "column",
          height: "100%",
          justifyContent: "space-between",
          padding: 80,
          width: "100%",
        }}
      >
        <div style={{ color: "#006aff", fontSize: 56, fontWeight: 700 }}>
          Ruvo
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 84, fontWeight: 700, letterSpacing: -3, lineHeight: 1.05 }}>
            {`Reviewed rentals in ${CURRENT_MARKET}`}
          </div>
          <div style={{ color: "#56615c", fontSize: 36, marginTop: 24 }}>
            Every listing is reviewed by a person before it goes live.
          </div>
        </div>
      </div>
    ),
    size,
  );
}
