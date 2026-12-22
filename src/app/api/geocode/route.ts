import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

interface NominatimAddress {
  road?: string;
  pedestrian?: string;
  footway?: string;
  residential?: string;
  neighbourhood?: string;
  hamlet?: string;
  village?: string;
  suburb?: string;
  city_district?: string;
  town?: string;
  city?: string;
  county?: string;
}

function formatIndonesianAddress(
  address: NominatimAddress | undefined,
  displayName: string | undefined,
  lat: number,
  lng: number
): string {
  const parts: string[] = [];
  const pushUnique = (val?: string) => {
    const clean = val?.trim();
    if (!clean) return;
    if (!parts.some((p) => p.toLowerCase() === clean.toLowerCase())) {
      parts.push(clean);
    }
  };

  if (address) {
    pushUnique(
      address.road ||
        address.pedestrian ||
        address.footway ||
        address.residential ||
        address.neighbourhood ||
        address.hamlet
    );
    pushUnique(address.village || address.suburb || address.city_district);
    if (parts.length < 2) {
      pushUnique(address.town || address.city || address.county);
    }
  }

  if (parts.length > 0) {
    return parts.slice(0, 3).join(", ").slice(0, 180);
  }

  if (displayName && displayName.trim()) {
    return displayName
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 2)
      .join(", ")
      .slice(0, 180);
  }

  return `Lokasi (${lat.toFixed(5)}, ${lng.toFixed(5)})`;
}

export async function GET(req: NextRequest) {
  const latRaw = req.nextUrl.searchParams.get("lat");
  const lngRaw = req.nextUrl.searchParams.get("lng");
  const lat = Number(latRaw);
  const lng = Number(lngRaw);

  if (
    latRaw === null ||
    lngRaw === null ||
    !Number.isFinite(lat) ||
    !Number.isFinite(lng) ||
    lat < -90 ||
    lat > 90 ||
    lng < -180 ||
    lng > 180
  ) {
    return NextResponse.json(
      { error: "Parameter koordinat lat/lng tidak valid." },
      { status: 400 }
    );
  }

  const fallbackLabel = `Lokasi (${lat.toFixed(5)}, ${lng.toFixed(5)})`;

  try {
    const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(
      lat
    )}&lon=${encodeURIComponent(lng)}&zoom=18&addressdetails=1`;

    const resp = await fetch(url, {
      headers: {
        "User-Agent": "RoadSenseAI/1.0 (https://roadsense.id)",
        "Accept-Language": "id",
      },
      signal: AbortSignal.timeout(5000),
      cache: "no-store",
    });

    if (!resp.ok) {
      return NextResponse.json({ label: fallbackLabel, fallback: true });
    }

    const data = (await resp.json()) as {
      address?: NominatimAddress;
      display_name?: string;
    };
    const label = formatIndonesianAddress(data.address, data.display_name, lat, lng);
    return NextResponse.json({ label, fallback: false });
  } catch {
    return NextResponse.json({ label: fallbackLabel, fallback: true });
  }
}
