import { NextResponse } from 'next/server';
import db from '@/lib/db';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const city = searchParams.get('city')?.toLowerCase().trim();
    const category = searchParams.get('category')?.toLowerCase().trim();

    if (!city || !category) {
      return NextResponse.json({ error: 'Missing city or category query parameters' }, { status: 400 });
    }

    const stmt = db.prepare('SELECT pio_title, department FROM pio_routing WHERE city = ? AND category = ?');
    const result = stmt.get(city, category) as { pio_title: string; department: string } | undefined;

    if (!result) {
      // Fallback: Query a generic "other" category for the selected city
      const fallbackStmt = db.prepare('SELECT pio_title, department FROM pio_routing WHERE city = ? AND category = "other"');
      const fallbackResult = fallbackStmt.get(city) as { pio_title: string; department: string } | undefined;

      if (fallbackResult) {
        return NextResponse.json(fallbackResult);
      }

      // Final fallback if the city isn't mapped at all
      return NextResponse.json({
        pio_title: 'Public Information Officer (PIO)',
        department: 'Office of the Ward Administration / Local Municipal Corporation Office'
      });
    }

    return NextResponse.json(result);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
