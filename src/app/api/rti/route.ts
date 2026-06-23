import { NextResponse } from 'next/server';
import db from '@/lib/db';

export async function GET() {
  try {
    const stmt = db.prepare('SELECT * FROM rti_logs ORDER BY generated_at DESC');
    const logs = stmt.all();
    return NextResponse.json(logs);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { department, applicant_name, queries } = body;

    if (!department || !applicant_name || !queries) {
      return NextResponse.json({ error: 'Missing required parameters' }, { status: 400 });
    }

    const stmt = db.prepare(`
      INSERT INTO rti_logs (department, applicant_name, queries, filed, generated_at)
      VALUES (?, ?, ?, 0, ?)
    `);
    const result = stmt.run(department, applicant_name, queries, new Date().toISOString());

    return NextResponse.json({ id: result.lastInsertRowid, success: true }, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
