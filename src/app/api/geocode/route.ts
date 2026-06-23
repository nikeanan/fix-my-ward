import { NextResponse } from 'next/server';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const lat = searchParams.get('lat');
    const lng = searchParams.get('lng');

    if (!lat || !lng) {
      return NextResponse.json({ error: 'Missing coordinates (lat or lng)' }, { status: 400 });
    }

    // Call OpenStreetMap Nominatim reverse geocoding API with a proper User-Agent
    const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`, {
      headers: {
        'User-Agent': 'FixMyWard-Civic-Accountability-App/1.0 (contact@fixmyward.org)'
      }
    });

    if (!res.ok) {
      throw new Error(`Nominatim API returned status: ${res.status}`);
    }

    const data = await res.json();
    return NextResponse.json({ address: data.display_name || '' });
  } catch (error: any) {
    console.error('Reverse geocoding server-side error:', error);
    return NextResponse.json({ error: error.message || 'Geocoding failed' }, { status: 500 });
  }
}
