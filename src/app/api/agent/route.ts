import { NextResponse } from 'next/server';
import { execFile } from 'child_process';
import path from 'path';

export async function POST(request: Request): Promise<Response> {
  try {
    const body = await request.json();
    const { department, category, title, description, latitude, longitude, customCity } = body;

    if (!department || !category) {
      return NextResponse.json({ error: 'Missing department or category' }, { status: 400 });
    }

    const pythonPath = path.resolve(process.cwd(), '.venv', 'Scripts', 'python.exe');
    const scriptPath = path.resolve(process.cwd(), 'run_agent.py');

    const args = [
      scriptPath,
      department,
      category,
      title || '',
      description || '',
      latitude !== undefined && latitude !== null ? latitude.toString() : '',
      longitude !== undefined && longitude !== null ? longitude.toString() : '',
      customCity || '',
    ];

    return new Promise<NextResponse>((resolve) => {
      execFile(pythonPath, args, (error, stdout, stderr) => {
        const output = stdout.trim();
        if (error || output.startsWith('Error:')) {
          const errorMsg = output.startsWith('Error:') ? output.substring(6).trim() : (stderr || error?.message || 'Unknown error');
          console.error('Failed to execute agent script:', errorMsg);
          resolve(NextResponse.json({ error: errorMsg }, { status: 500 }));
          return;
        }

        let resolvedDept = department;
        let queriesText = output;

        const deptIndex = output.indexOf('DEPT:');
        if (deptIndex !== -1) {
          const parsedOutput = output.substring(deptIndex);
          const lines = parsedOutput.split('\n');
          const deptLine = lines[0];
          resolvedDept = deptLine.substring(5).trim();
          
          let remainingLines = lines.slice(1);
          if (remainingLines.length > 0 && remainingLines[0].trim().startsWith('QUERIES:')) {
            remainingLines = remainingLines.slice(1);
          }
          queriesText = remainingLines.join('\n').trim();
        }

        resolve(NextResponse.json({ result: queriesText, department: resolvedDept }));
      });
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
