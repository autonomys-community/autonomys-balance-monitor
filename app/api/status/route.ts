import { NextResponse } from 'next/server'
import { checkBalances } from '@/lib/checkBalances'

export const dynamic = 'force-dynamic'
export const maxDuration = 30

export async function GET() {
  try {
    const result = await checkBalances()
    const httpStatus = result.status === 'ok' ? 200 : 503
    return NextResponse.json(result, { status: httpStatus })
  } catch (err) {
    return NextResponse.json(
      {
        status: 'error',
        checkedAt: new Date().toISOString(),
        error: err instanceof Error ? err.message : String(err),
        accounts: [],
      },
      { status: 503 },
    )
  }
}
