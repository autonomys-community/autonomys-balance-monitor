import fs from 'fs'
import path from 'path'
import { activate, address as toMainnetAddress } from '@autonomys/auto-utils'
import { balance } from '@autonomys/auto-consensus'

function loadConfig() {
  const localPath = path.join(process.cwd(), 'monitor.config.local.json')
  const defaultPath = path.join(process.cwd(), 'monitor.config.json')
  const filePath = fs.existsSync(localPath) ? localPath : defaultPath
  return JSON.parse(fs.readFileSync(filePath, 'utf-8'))
}

const config = loadConfig()

const AI3_DECIMALS = BigInt(10 ** 18)

export interface AccountConfig {
  address: string
  genesisPrefundId: number
  autoDriveSubsidyId?: number
  /** Optional display name override; generated from IDs if omitted. */
  name?: string
  note?: string
}

function padId(id: number): string {
  return String(id).padStart(2, '0')
}

export function buildAccountName(account: AccountConfig): string {
  if (account.name) return account.name
  return `Foundation Genesis Pre-fund ${padId(account.genesisPrefundId)}`
}

export interface AccountResult extends Omit<AccountConfig, 'name'> {
  name: string
  isAutoDrive: boolean
  mainnetAddress: string
  freeBalance: number
  status: 'ok' | 'alert' | 'error'
  error?: string
}

export interface Totals {
  total: number
  autoDriveTotal: number
  nonAutoDriveTotal: number
}

export interface StatusResult {
  status: 'ok' | 'alert' | 'error'
  checkedAt: string
  accounts: AccountResult[]
  totals: Totals
  subsidyThreshold: number
}

export async function checkBalances(): Promise<StatusResult> {
  const accounts = config.accounts as AccountConfig[]
  const subsidyThreshold = config.subsidyThreshold
  const checkedAt = new Date().toISOString()

  const api = await activate({ networkId: 'mainnet' })

  const results: AccountResult[] = await Promise.all(
    accounts.map(async (account) => {
      const mainnetAddress = toMainnetAddress(account.address)
      const name = buildAccountName(account)
      const isAutoDrive = account.autoDriveSubsidyId !== undefined
      try {
        const bal = await balance(api, account.address)
        const freeBalance = Number(BigInt(bal.free.toString()) / AI3_DECIMALS)
        return {
          ...account,
          name,
          isAutoDrive,
          mainnetAddress,
          freeBalance,
          status: isAutoDrive && freeBalance < subsidyThreshold ? 'alert' : 'ok',
        } satisfies AccountResult
      } catch (err) {
        return {
          ...account,
          name,
          isAutoDrive,
          mainnetAddress,
          freeBalance: 0,
          status: 'error',
          error: err instanceof Error ? err.message : String(err),
        } satisfies AccountResult
      }
    }),
  )

  await api.disconnect()

  const autoDriveTotal = results
    .filter((r) => r.isAutoDrive)
    .reduce((sum, r) => sum + r.freeBalance, 0)
  const nonAutoDriveTotal = results
    .filter((r) => !r.isAutoDrive)
    .reduce((sum, r) => sum + r.freeBalance, 0)
  const totals: Totals = {
    total: autoDriveTotal + nonAutoDriveTotal,
    autoDriveTotal,
    nonAutoDriveTotal,
  }

  const overallStatus = results.some((r) => r.status === 'alert' || r.status === 'error')
    ? results.some((r) => r.status === 'alert')
      ? 'alert'
      : 'error'
    : 'ok'

  return { status: overallStatus, checkedAt, accounts: results, totals, subsidyThreshold }
}
