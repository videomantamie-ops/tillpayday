import { useEffect, useRef, useState } from 'react'
import { BottomNav } from './components/BottomNav'
import { BudgetTab } from './components/BudgetTab'
import { HomeTab } from './components/HomeTab'
import { NightOutTab } from './components/NightOutTab'
import { PaydaySorterSheet } from './components/PaydaySorterSheet'
import { ShareTab } from './components/ShareTab'
import { useTillPayday } from './hooks/useTillPayday'
import { CURRENCIES } from './lib/money'
import type { TabId } from './types'

export default function App() {
  const app = useTillPayday()
  const [tab, setTab] = useState<TabId>('home')
  const [confirmReset, setConfirmReset] = useState(false)
  const [sorterOpen, setSorterOpen] = useState(false)
  const [homeEpoch, setHomeEpoch] = useState(0)
  const mainRef = useRef<HTMLElement>(null)

  useEffect(() => {
    mainRef.current?.scrollTo(0, 0)
  }, [tab])

  return (
    <div className="desktop-stage">
      <div className="app-shell">
        <header className="topbar">
          <p className="brand">TillPayday</p>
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
        </header>

        <main className="app-main" ref={mainRef}>
          {tab === 'home' && (
            <HomeTab
              key={homeEpoch}
              state={app.state}
              snapshot={app.snapshot}
              onBalance={app.setBalance}
              onPayday={app.setPaydayDate}
              onLogSpend={app.logSpend}
              onLoadDemo={() => {
                app.loadDemo()
                setHomeEpoch((value) => value + 1)
              }}
              onReset={() => setConfirmReset(true)}
              onOpenBills={() => setTab('budget')}
              onSortPayday={() => setSorterOpen(true)}
              onHideProtected={app.setHideProtectedMoney}
            />
          )}
          {tab === 'nightout' && (
            <NightOutTab
              state={app.state}
              snapshot={app.snapshot}
              lockActive={app.lockActive}
              onSetCap={app.setNightCap}
              onEnableLock={app.enableNightLock}
              onSimulate={app.simulateCharge}
            />
          )}
          {tab === 'budget' && (
            <BudgetTab
              state={app.state}
              snapshot={app.snapshot}
              onAdd={app.addBill}
              onUpdate={app.updateBill}
              onDelete={app.deleteBill}
              onTogglePaid={app.toggleBillPaid}
              onMarkPaid={app.markBillPaid}
              onSetBudget={app.setCategoryBudget}
              onSetCushion={app.setJanCushion}
              onAddSpace={app.addSpace}
              onUpdateSpace={app.updateSpace}
              onDeleteSpace={app.deleteSpace}
              onOpenNightOut={() => setTab('nightout')}
            />
          )}
          {tab === 'share' && (
            <ShareTab
              state={app.state}
              snapshot={app.snapshot}
              onToggleHide={app.setHideShareAmounts}
            />
          )}
        </main>

        <BottomNav tab={tab} onChange={setTab} />

        {!app.state.onboarded && (
          <div className="welcome-screen">
            <div className="welcome-card">
              <p className="eyebrow">Januworry ends here</p>
              <h2>Make it to payday without guessing.</h2>
              <p>
                TillPayday turns your balance, bills, and next payday into one daily safe-to-spend number — then
                guards the night out that usually wrecks January.
              </p>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  app.loadDemo()
                  setHomeEpoch((value) => value + 1)
                  setTab('home')
                }}
              >
                Load Demo December Scenario
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => {
                  app.completeOnboarding()
                  setHomeEpoch((value) => value + 1)
                  setTab('home')
                  setSorterOpen(true)
                }}
              >
                Sort Payday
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
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => {
                  app.resetAll()
                  app.completeOnboarding()
                  setConfirmReset(false)
                  setHomeEpoch((value) => value + 1)
                  setTab('home')
                  setSorterOpen(true)
                }}
              >
                Reset and Sort Payday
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
