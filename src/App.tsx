import { useEffect, useRef, useState } from 'react'
import { BottomNav } from './components/BottomNav'
import { BudgetTab } from './components/BudgetTab'
import { HomeTab } from './components/HomeTab'
import { NewPaydaySheet } from './components/NewPaydaySheet'
import { NightOutTab } from './components/NightOutTab'
import { PayTab } from './components/PayTab'
import { PaydaySorterSheet } from './components/PaydaySorterSheet'
import { ShareTab } from './components/ShareTab'
import { SmsSheet } from './components/SmsSheet'
import { useTillPayday } from './hooks/useTillPayday'
import { compartmentViews } from './lib/compartments'
import { formatDaily, formatMoney, CURRENCIES } from './lib/money'
import { compartmentLabel, type SmsCompartment } from './lib/sms'
import type { TabId } from './types'

export default function App() {
  const app = useTillPayday()
  const [tab, setTab] = useState<TabId>('home')
  const [confirmReset, setConfirmReset] = useState(false)
  const [sorterOpen, setSorterOpen] = useState(false)
  const [newPaydayOpen, setNewPaydayOpen] = useState(false)
  const [smsOpen, setSmsOpen] = useState(false)
  const [shareOpen, setShareOpen] = useState(false)
  const [banner, setBanner] = useState('')
  const [homeEpoch, setHomeEpoch] = useState(0)
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    try {
      return localStorage.getItem('tillpayday.theme') === 'light' ? 'light' : 'dark'
    } catch {
      return 'dark'
    }
  })
  const mainRef = useRef<HTMLElement>(null)

  function toggleTheme() {
    setTheme((current) => {
      const next = current === 'dark' ? 'light' : 'dark'
      try {
        localStorage.setItem('tillpayday.theme', next)
      } catch {
        // Theme preference is optional.
      }
      return next
    })
  }

  useEffect(() => {
    mainRef.current?.scrollTo(0, 0)
  }, [tab, shareOpen])

  useEffect(() => {
    if (!banner) return
    const timer = window.setTimeout(() => setBanner(''), 5200)
    return () => window.clearTimeout(timer)
  }, [banner])

  function fireSpendAlert(merchant: string, amount: number, compartment: SmsCompartment) {
    const views = compartmentViews(app.state)
    const pocket =
      compartment === 'fuel'
        ? views.find((item) => item.id === 'fuel')
        : compartment === 'groceries'
          ? views.find((item) => item.id === 'groceries')
          : compartment === 'takeaways'
            ? views.find((item) => item.id === 'takeaways')
            : null
    const left = pocket ? Math.max(0, pocket.left - amount) : Math.max(0, app.snapshot.pool - amount)
    const nextDaily = app.snapshot.daysForMath > 0 ? Math.max(0, app.snapshot.pool - amount) / app.snapshot.daysForMath : 0
    const message = `TillPayday · Just now — You spent ${formatMoney(amount, app.state.currency)} at ${merchant} (${compartmentLabel(compartment)}). ${formatMoney(left, app.state.currency)} left for ${compartmentLabel(compartment)} · ${formatDaily(nextDaily, app.state.currency)}/day safe till payday.`
    setBanner(message)
    if (app.state.pushAlertsEnabled && 'Notification' in window && Notification.permission === 'granted') {
      new Notification('TillPayday', { body: message })
    }
  }

  return (
    <div className="desktop-stage">
      <div className={`app-shell theme-${theme}`}>
        {banner && (
          <div className="push-banner" role="status">
            {banner}
          </div>
        )}
        <header className="topbar kit-topbar">
          <p className="brand">TillPayday</p>
          <div className="header-actions">
            <label className="currency-switch">
              <span className="sr-only">Currency</span>
              <select
                value={app.state.currency}
                onChange={(event) => app.setCurrency(event.target.value as typeof app.state.currency)}
              >
                {CURRENCIES.map((item) => (
                  <option key={item.code} value={item.code}>
                    {item.label}
                  </option>
                ))}
              </select>
            </label>
            <button type="button" className="theme-toggle" onClick={toggleTheme} aria-label="Toggle light or dark mode">
              {theme === 'dark' ? '☀' : '☾'}
            </button>
          </div>
        </header>

        <main className="app-main" ref={mainRef}>
          {shareOpen ? (
            <ShareTab
              state={app.state}
              snapshot={app.snapshot}
              onToggleHide={app.setHideShareAmounts}
            />
          ) : tab === 'home' ? (
            <HomeTab
              key={homeEpoch}
              state={app.state}
              snapshot={app.snapshot}
              onOpenPay={() => setTab('pay')}
              onOpenNightOut={() => setTab('nightout')}
              onOpenSpaces={() => setTab('budget')}
              onLogSpend={app.logSpend}
              onSetBudget={app.setCategoryBudget}
              onConfirmSms={(input) => {
                app.confirmBankSpend({ amount: input.amount, category: input.category, note: input.note })
                fireSpendAlert(input.merchant, input.amount, input.compartment as SmsCompartment)
              }}
            />
          ) : tab === 'pay' ? (
            <PayTab
              state={app.state}
              snapshot={app.snapshot}
              onMarkPaid={app.markBillPaid}
              onTogglePaid={app.toggleBillPaid}
              onNewPayday={() => setNewPaydayOpen(true)}
            />
          ) : tab === 'nightout' ? (
            <NightOutTab
              state={app.state}
              snapshot={app.snapshot}
              lockActive={app.lockActive}
              onSetCap={app.setNightCap}
              onSetTitle={app.setLimiterTitle}
              onSetCooldown={app.setLimiterCooldown}
              onEnableLock={app.enableNightLock}
              onSimulate={app.simulateCharge}
            />
          ) : (
            <BudgetTab
              state={app.state}
              snapshot={app.snapshot}
              onHideProtected={app.setHideProtectedMoney}
              onSortPayday={app.sortPaydayIntoSpaces}
            />
          )}
        </main>

        <BottomNav
          tab={tab}
          onChange={(next) => {
            setShareOpen(false)
            setTab(next)
          }}
        />

        {!app.state.onboarded && (
          <div className="welcome-screen">
            <div className="welcome-card">
              <p className="eyebrow">Januworry ends here</p>
              <h2>Make it to payday without guessing.</h2>
              <p>
                TillPayday turns your salary, bills, and next payday into a live runway with daily safe-to-spend.
              </p>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  app.loadSalaryDemo()
                  setHomeEpoch((value) => value + 1)
                  setTab('home')
                }}
              >
                Salary Demo (R35,000)
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => {
                  app.completeOnboarding()
                  setHomeEpoch((value) => value + 1)
                  setTab('home')
                  setNewPaydayOpen(true)
                }}
              >
                New Payday
              </button>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => {
                  app.completeOnboarding()
                  setHomeEpoch((value) => value + 1)
                  setTab('home')
                }}
              >
                Enter my real numbers
              </button>
            </div>
          </div>
        )}

        {sorterOpen && (
          <PaydaySorterSheet
            currency={app.state.currency}
            initialAmount={app.state.balance}
            initialDate={app.state.paydayDate}
            unpaidBills={app.snapshot.unpaidBills}
            initialBills={app.snapshot.billsProtected}
            initialNightOut={app.state.nightOut.cap}
            initialCushion={app.state.janCushion}
            customProtected={app.snapshot.customProtected}
            onClose={() => setSorterOpen(false)}
            onApply={app.applyPaydaySplit}
          />
        )}

        {newPaydayOpen && (
          <NewPaydaySheet
            state={app.state}
            currency={app.state.currency}
            onClose={() => setNewPaydayOpen(false)}
            onApply={app.startNewPayday}
          />
        )}

        {smsOpen && (
          <SmsSheet
            currency={app.state.currency}
            pushEnabled={app.state.pushAlertsEnabled}
            onTogglePush={app.setPushAlertsEnabled}
            onClose={() => setSmsOpen(false)}
            onConfirm={(input) => {
              app.confirmBankSpend({ amount: input.amount, category: input.category, note: input.note })
              fireSpendAlert(input.merchant, input.amount, input.compartment)
            }}
          />
        )}

        {confirmReset && (
          <div className="welcome-screen">
            <div className="welcome-card">
              <h2>Reset TillPayday?</h2>
              <p>This clears balance, bills, spends, Spaces, EFT payees, and the night-out cap from this device.</p>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  app.resetAll()
                  setConfirmReset(false)
                  setHomeEpoch((value) => value + 1)
                  setTab('home')
                }}
              >
                Yes, reset everything
              </button>
              <button type="button" className="btn btn-ghost" onClick={() => setConfirmReset(false)}>
                Keep my numbers
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
