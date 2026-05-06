import { NextRequest, NextResponse } from 'next/server'
import { checkBalances } from '@/lib/checkBalances'

export const dynamic = 'force-dynamic'
export const maxDuration = 30

export async function GET(req: NextRequest) {
  const param = req.nextUrl.searchParams.get('threshold')
  const threshold = Number(param)

  if (!param || isNaN(threshold) || threshold < 0) {
    return NextResponse.json(
      { error: 'Missing or invalid required query parameter: threshold (non-negative number)' },
      { status: 400 },
    )
  }

  try {
    const result = await checkBalances()
    const { autoDriveTotal, total, nonAutoDriveTotal } = result.totals
    const ok = autoDriveTotal >= threshold
    return NextResponse.json(
      {
        status: ok ? 'ok' : 'alert',
        autoDriveTotal,
        nonAutoDriveTotal,
        total,
        threshold,
        checkedAt: result.checkedAt,
      },
      { status: ok ? 200 : 503 },
    )
  } catch (err) {
    return NextResponse.json(
      {
        status: 'error',
        error: err instanceof Error ? err.message : String(err),
        checkedAt: new Date().toISOString(),
      },
      { status: 503 },
    )
  }
}
