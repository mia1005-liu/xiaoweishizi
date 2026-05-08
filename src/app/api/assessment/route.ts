import { NextRequest, NextResponse } from 'next/server';

// 内存缓存（简单实现）
const results: Array<{
  id: string;
  childName: string;
  vocabulary: number;
  percentile: number;
  level: string;
  earlyExit: boolean;
  createdAt: string;
}> = [];

// 累计测评人数（模拟）
let totalParticipants = 128956;

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { childName, vocabulary, percentile, level, earlyExit } = body;

    if (typeof vocabulary !== 'number' || typeof childName !== 'string') {
      return NextResponse.json(
        { error: '参数错误' },
        { status: 400 }
      );
    }

    totalParticipants++;

    const record = {
      id: crypto.randomUUID(),
      childName: childName || '匿名小朋友',
      vocabulary,
      percentile: percentile || 50,
      level: level || '未评级',
      earlyExit: earlyExit || false,
      createdAt: new Date().toISOString(),
    };

    results.push(record);

    return NextResponse.json({
      success: true,
      data: record,
    });
  } catch {
    return NextResponse.json(
      { error: '服务器错误' },
      { status: 500 }
    );
  }
}

export async function GET() {
  return NextResponse.json({
    totalParticipants,
    recentResults: results.slice(-10),
  });
}
