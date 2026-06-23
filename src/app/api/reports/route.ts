import { NextResponse } from 'next/server';
import db from '@/lib/db';

export async function GET() {
  try {
    const stmt = db.prepare('SELECT * FROM reports ORDER BY created_at DESC');
    const reports = stmt.all();
    return NextResponse.json(reports);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { title, description, category, latitude, longitude, photo, applicant_name, applicant_phone } = body;

    if (!title || !description || !category || latitude === undefined || longitude === undefined || !applicant_name || !applicant_phone) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    const stmt = db.prepare(`
      INSERT INTO reports (title, description, category, status, latitude, longitude, photo, applicant_name, applicant_phone, created_at)
      VALUES (?, ?, ?, 'reported', ?, ?, ?, ?, ?, ?)
    `);

    const result = stmt.run(
      title,
      description,
      category,
      latitude,
      longitude,
      photo || null,
      applicant_name,
      applicant_phone,
      new Date().toISOString()
    );

    return NextResponse.json({ id: result.lastInsertRowid, success: true }, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
