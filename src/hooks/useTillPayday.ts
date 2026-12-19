import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { buildSnapshot, isLockActive } from '../lib/calc'
import { demoDecemberState, demoSalaryState, emptyState } from '../lib/demo'
import { allocateLeftover } from '../lib/compartments'
import { defaultPaydayISO, toISODate, addDays } from '../lib/dates'
import { uid } from '../lib/ids'
import { clampMoney } from '../lib/money'
import { clearState, loadState, saveState } from '../lib/storage'
import { emptyEft } from '../lib/eft'
import type {
  AppState,
  Bill,
  BillKind,
  BudgetCategory,
  CurrencyCode,
  CustomSpace,
  EftDetails,
  RecurringExpense,
  SpendCategory,
} from '../types'
import type { PaydaySplit } from '../lib/spaces'

export type ChargeResult = {
  status: 'approved' | 'declined' | 'warning' | 'invalid'
  message: string
  remainingBalance: number
  usedRatio: number
}

export function useTillPayday() {
  const [state, setState] = useState<AppState>(() => loadState())
  const [now, setNow] = useState(() => Date.now())
  const stateRef = useRef(state)

  useEffect(() => {
    stateRef.current = state
    saveState(state)
  }, [state])

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 30_000)
    return () => window.clearInterval(timer)
  }, [])

  const snapshot = useMemo(() => buildSnapshot(state, new Date(now)), [state, now])
  const lockActive = isLockActive(state.nightOut.lockUntil, now)

  const commit = useCallback((next: AppState) => {
    stateRef.current = next
    setState(next)
  }, [])

  const update = useCallback((patch: Partial<AppState> | ((current: AppState) => AppState)) => {
    setState((current) => {
      const next = typeof patch === 'function' ? patch(current) : { ...current, ...patch }
      stateRef.current = next
      return next
    })
  }, [])

  const setCurrency = useCallback((currency: CurrencyCode) => update({ currency }), [update])
  const setBalance = useCallback((balance: number) => update({ balance: clampMoney(balance) }), [update])
  const setPaydayDate = useCallback((paydayDate: string) => update({ paydayDate }), [update])
  const setHideShareAmounts = useCallback(
    (hideShareAmounts: boolean) => update({ hideShareAmounts }),
    [update],
  )
  const setHideProtectedMoney = useCallback(
    (hideProtectedMoney: boolean) => update({ hideProtectedMoney }),
    [update],
  )
  const setJanCushion = useCallback((janCushion: number) => update({ janCushion: Math.max(0, clampMoney(janCushion)) }), [update])
  const setBillsReserve = useCallback(
    (billsReserve: number) => update({ billsReserve: Math.max(0, clampMoney(billsReserve)) }),
    [update],
  )

  const completeOnboarding = useCallback(() => update({ onboarded: true }), [update])

  const loadDemo = useCallback(() => {
    commit(demoDecemberState())
  }, [commit])

  const loadSalaryDemo = useCallback(() => {
    commit(demoSalaryState())
  }, [commit])

  const syncTemplate = (bills: Bill[]): RecurringExpense[] =>
    bills.map((bill) => ({
      id: bill.id,
      name: bill.name,
      amount: bill.amount,
      kind: bill.kind,
      eft: bill.eft,
    }))

  const resetAll = useCallback(() => {
    clearState()
    commit(emptyState())
  }, [commit])

  const addBill = useCallback((input: { name: string; amount: number; dueDate: string; kind: BillKind; eft?: EftDetails }) => {
    const bill: Bill = {
      id: uid('bill'),
      name: input.name.trim(),
      amount: Math.max(0, clampMoney(input.amount)),
      dueDate: input.dueDate,
      paid: false,
      paidAt: null,
      kind: input.kind,
      eft: input.eft ?? emptyEft(),
    }
    if (!bill.name) return
    update((current) => {
      const bills = [...current.bills, bill]
      return { ...current, bills, recurringTemplate: syncTemplate(bills) }
    })
  }, [update])

  const updateBill = useCallback((id: string, patch: Partial<Bill>) => {
    update((current) => {
      const bills = current.bills.map((bill) =>
        bill.id === id
          ? {
              ...bill,
              ...patch,
              amount: patch.amount === undefined ? bill.amount : Math.max(0, clampMoney(patch.amount)),
              name: patch.name === undefined ? bill.name : patch.name,
              eft: patch.eft ? { ...bill.eft, ...patch.eft } : bill.eft,
            }
          : bill,
      )
      return { ...current, bills, recurringTemplate: syncTemplate(bills) }
    })
  }, [update])

  const deleteBill = useCallback((id: string) => {
    update((current) => {
      const bills = current.bills.filter((bill) => bill.id !== id)
      return { ...current, bills, recurringTemplate: syncTemplate(bills) }
    })
  }, [update])

  const toggleBillPaid = useCallback((id: string) => {
    update((current) => {
      const bill = current.bills.find((item) => item.id === id)
      if (!bill) return current
      const nextPaid = !bill.paid
      const balance = clampMoney(current.balance + (nextPaid ? -bill.amount : bill.amount))
      return {
        ...current,
        balance,
        bills: current.bills.map((item) =>
          item.id === id ? { ...item, paid: nextPaid, paidAt: nextPaid ? Date.now() : null } : item,
        ),
      }
    })
  }, [update])

  const logSpend = useCallback(
    (input: { amount: number; category: SpendCategory; note?: string; enforceNightCap?: boolean }) => {
      const current = stateRef.current
      const amount = clampMoney(input.amount)
      if (amount <= 0) return { ok: false as const, reason: 'Enter an amount above zero.' }

      if (input.category === 'nightout' && input.enforceNightCap !== false && current.nightOut.cap > 0) {
        const remaining = clampMoney(current.nightOut.cap - current.nightOut.spent)
        if (amount - remaining > 0.001) {
          return {
            ok: false as const,
            reason: `Limiter only has ${remaining.toFixed(2)} left. Open Limiter to review the cap.`,
          }
        }
      }

      const spend = {
        id: uid('spend'),
        amount,
        category: input.category,
        note: input.note?.trim() ?? '',
        createdAt: Date.now(),
      }

      setState((prev) => {
        const nightOut =
          input.category === 'nightout'
            ? {
                ...prev.nightOut,
                spent: clampMoney(prev.nightOut.spent + amount),
              }
            : prev.nightOut

        const next = {
          ...prev,
          onboarded: true,
          balance: clampMoney(prev.balance - amount),
          spends: [spend, ...prev.spends].slice(0, 80),
          nightOut,
        }
        stateRef.current = next
        return next
      })

      return { ok: true as const }
    },
    [],
  )

  const setNightCap = useCallback((cap: number) => {
    const current = stateRef.current
    const nextCap = Math.max(0, clampMoney(cap))
    if (isLockActive(current.nightOut.lockUntil) && nextCap > current.nightOut.cap) {
      return {
        ok: false as const,
        reason: 'Lock Active. You can lower the cap, but you cannot raise it until morning.',
      }
    }
    update((prev) => ({ ...prev, nightOut: { ...prev.nightOut, cap: nextCap } }))
    return { ok: true as const }
  }, [update])

  const setLimiterTitle = useCallback((title: string) => {
    const next = title.trim() || 'Night Out'
    update((current) => ({ ...current, nightOut: { ...current.nightOut, title: next } }))
  }, [update])

  const setLimiterCooldown = useCallback((cooldownMs: number) => {
    update((current) => ({ ...current, nightOut: { ...current.nightOut, cooldownMs } }))
  }, [update])

  const enableNightLock = useCallback(() => {
    update((current) => ({
      ...current,
      nightOut: {
        ...current.nightOut,
        lockUntil: Date.now() + (current.nightOut.cooldownMs || 24 * 60 * 60 * 1000),
      },
    }))
  }, [update])

  const sortPaydayIntoSpaces = useCallback(() => {
    update((current) => {
      const salary = current.monthlySalary || current.balance
      let moved = 0
      const spaces = current.spaces.map((space) => {
        const amount = clampMoney(salary * Math.max(0, space.share))
        moved += amount
        return { ...space, saved: clampMoney(space.saved + amount), target: clampMoney(space.saved + amount) }
      })
      return {
        ...current,
        spaces,
        balance: clampMoney(Math.max(0, current.balance - moved)),
      }
    })
  }, [update])

  const simulateCharge = useCallback((label: string, amountRaw: number): ChargeResult => {
    const current = stateRef.current
    const amount = clampMoney(amountRaw)
    if (amount <= 0) {
      return {
        status: 'invalid',
        message: 'Enter a charge above zero.',
        remainingBalance: current.balance,
        usedRatio: 0,
      }
    }

    const cap = current.nightOut.cap
    if (cap <= 0) {
      return {
        status: 'invalid',
        message: 'Set a Limiter cap before tapping the demo card.',
        remainingBalance: current.balance,
        usedRatio: 0,
      }
    }

    const nextSpent = clampMoney(current.nightOut.spent + amount)
    const chargeBase = {
      id: uid('chg'),
      label,
      amount,
      createdAt: Date.now(),
    }

    if (nextSpent - cap > 0.001) {
      setState((prev) => {
        const next = {
          ...prev,
          nightOut: {
            ...prev.nightOut,
            charges: [{ ...chargeBase, declined: true }, ...prev.nightOut.charges].slice(0, 40),
          },
        }
        stateRef.current = next
        return next
      })
      return {
        status: 'declined',
        message: 'DECLINED — Night-Out Cap Reached!',
        remainingBalance: current.balance,
        usedRatio: current.nightOut.spent / cap,
      }
    }

    const usedRatio = nextSpent / cap
    const warning = usedRatio >= 0.8
    setState((prev) => {
      const next = {
        ...prev,
        onboarded: true,
        balance: clampMoney(prev.balance - amount),
        spends: [
          {
            id: uid('spend'),
            amount,
            category: 'nightout' as const,
            note: label,
            createdAt: Date.now(),
          },
          ...prev.spends,
        ].slice(0, 80),
        nightOut: {
          ...prev.nightOut,
          spent: clampMoney(prev.nightOut.spent + amount),
          charges: [{ ...chargeBase, declined: false }, ...prev.nightOut.charges].slice(0, 40),
        },
      }
      stateRef.current = next
      return next
    })

    return {
      status: warning ? 'warning' : 'approved',
      message: warning
        ? `80% Warning: ${Math.round(usedRatio * 100)}% of tonight's cap is gone.`
        : `${label} approved.`,
      remainingBalance: clampMoney(current.balance - amount),
      usedRatio,
    }
  }, [])

  const markBillPaid = useCallback((id: string) => {
    update((current) => {
      const bill = current.bills.find((item) => item.id === id)
      if (!bill || bill.paid) return current
      return {
        ...current,
        balance: clampMoney(current.balance - bill.amount),
        bills: current.bills.map((item) =>
          item.id === id ? { ...item, paid: true, paidAt: Date.now() } : item,
        ),
      }
    })
  }, [update])

  const applyPaydaySplit = useCallback((split: PaydaySplit) => {
    const current = stateRef.current
    const amount = Math.max(0, clampMoney(split.amount))
    const nightOut = Math.max(0, clampMoney(split.nightOut))
    if (isLockActive(current.nightOut.lockUntil) && nightOut > current.nightOut.cap) {
      return {
        ok: false as const,
        reason: 'Lock Active. You can lower the night-out cap, but you cannot raise it until morning.',
      }
    }
    update((prev) => ({
      ...prev,
      onboarded: true,
      balance: amount,
      paydayDate: split.paydayDate,
      billsReserve: Math.max(0, clampMoney(split.bills)),
      janCushion: Math.max(0, clampMoney(split.cushion)),
      nightOut: { ...prev.nightOut, cap: nightOut },
    }))
    return { ok: true as const }
  }, [update])

  const addSpace = useCallback((input: { name: string; target: number; protected: boolean }) => {
    const name = input.name.trim()
    if (!name) return
    const space: CustomSpace = {
      id: uid('space'),
      name,
      target: Math.max(0, clampMoney(input.target)),
      saved: Math.max(0, clampMoney(input.target)),
      share: 0,
      protected: input.protected,
    }
    update((current) => ({ ...current, spaces: [...current.spaces, space] }))
  }, [update])

  const updateSpace = useCallback((id: string, patch: Partial<CustomSpace>) => {
    update((current) => ({
      ...current,
      spaces: current.spaces.map((space) =>
        space.id === id
          ? {
              ...space,
              ...patch,
              name: patch.name === undefined ? space.name : patch.name.trim() || space.name,
              target: patch.target === undefined ? space.target : Math.max(0, clampMoney(patch.target)),
            }
          : space,
      ),
    }))
  }, [update])

  const deleteSpace = useCallback((id: string) => {
    update((current) => ({ ...current, spaces: current.spaces.filter((space) => space.id !== id) }))
  }, [update])

  const setCategoryBudget = useCallback((category: BudgetCategory, amount: number) => {
    update((current) => ({
      ...current,
      categoryBudgets: {
        ...current.categoryBudgets,
        [category]: Math.max(0, clampMoney(amount)),
      },
    }))
  }, [update])

  const startNewPayday = useCallback((salary: number, paydayDate: string) => {
    const amount = Math.max(0, clampMoney(salary))
    update((current) => {
      const template =
        current.recurringTemplate.length > 0
          ? current.recurringTemplate
          : syncTemplate(current.bills)
      const bills: Bill[] = template.map((item, index) => ({
        id: uid('bill'),
        name: item.name,
        amount: item.amount,
        dueDate: paydayDate || toISODate(addDays(new Date(), 3 + index)),
        paid: false,
        paidAt: null,
        kind: item.kind,
        eft: item.eft,
      }))
      const billsTotal = bills.reduce((sum, bill) => sum + bill.amount, 0)
      const leftover = allocateLeftover(amount - billsTotal)
      return {
        ...current,
        onboarded: true,
        balance: amount,
        monthlySalary: amount,
        paydayDate: paydayDate || defaultPaydayISO(),
        bills,
        spends: [],
        recurringTemplate: template,
        billsReserve: 0,
        janCushion: leftover.cushion,
        categoryBudgets: {
          ...current.categoryBudgets,
          groceries: leftover.groceries,
          transport: leftover.fuel,
          nightout: leftover.takeaways,
          food: 0,
        },
        nightOut: {
          ...current.nightOut,
          cap: leftover.takeaways,
          spent: 0,
          charges: [],
        },
      }
    })
  }, [update])

  const confirmBankSpend = useCallback(
    (input: { amount: number; category: SpendCategory; note: string }) => {
      return logSpend({ ...input, enforceNightCap: false })
    },
    [logSpend],
  )

  const setPushAlertsEnabled = useCallback(
    (pushAlertsEnabled: boolean) => update({ pushAlertsEnabled }),
    [update],
  )

  const resetNightSpent = useCallback(() => {
    update((current) => ({
      ...current,
      nightOut: { ...current.nightOut, spent: 0, charges: [] },
    }))
  }, [update])

  return {
    state,
    snapshot,
    lockActive,
    now,
    setCurrency,
    setBalance,
    setPaydayDate,
    setHideShareAmounts,
    setHideProtectedMoney,
    setJanCushion,
    setBillsReserve,
    applyPaydaySplit,
    addSpace,
    updateSpace,
    deleteSpace,
    completeOnboarding,
    loadDemo,
    loadSalaryDemo,
    startNewPayday,
    confirmBankSpend,
    setPushAlertsEnabled,
    resetAll,
    addBill,
    updateBill,
    deleteBill,
    toggleBillPaid,
    markBillPaid,
    setCategoryBudget,
    logSpend,
    setNightCap,
    setLimiterTitle,
    setLimiterCooldown,
    sortPaydayIntoSpaces,
    enableNightLock,
    simulateCharge,
    resetNightSpent,
  }
}
