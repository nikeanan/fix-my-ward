import { NextResponse } from 'next/server';
import db from '@/lib/db';

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { filed } = body;

    if (filed === undefined) {
      return NextResponse.json({ error: 'Missing filed state value' }, { status: 400 });
    }

    const filedVal = filed ? 1 : 0;
    const filedAt = filed ? new Date().toISOString() : null;

    const stmt = db.prepare('UPDATE rti_logs SET filed = ?, filed_at = ? WHERE id = ?');
    const result = stmt.run(filedVal, filedAt, id);

    if (result.changes === 0) {
      return NextResponse.json({ error: 'RTI Log not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
