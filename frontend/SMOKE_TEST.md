## SMOKE TEST CHECKLIST — Phase 4 Frontend

□ 1. IST Clock: Header shows correct IST time ticking every second  
      → Open browser at 2pm. Verify HH:MM:SS increments. No UTC offset visible anywhere.

□ 2. RBI Badge visible: 🟢 GREEN shown at app load (baseline KPIs in range)

□ 3. Baseline scenario: Click [Baseline] button  
      → Agent messages stream in with correct emojis and agent labels  
      → KPI tiles update: CPU ~62%, UPI TPS ~1,840, Revenue ~₹73 Cr/min  
      → All 4 charts render without errors  
      → Event banner: NOT shown (baseline has no India event)

□ 4. Republic Day Sale scenario: Click [Republic Day Sale]  
      → Event banner appears: "🎆 Republic Day Sale — Jan 26 2026 | RTGS/NEFT CLOSED | UPI/IMPS only"  
      → RBI badge turns 🟡 YELLOW (upiSuccessRate 99.2%)  
      → Rail Breakdown chart: RTGS and NEFT bars are near-zero  
      → Agent stream shows all 12 expected messages ending with pod scaling recommendation  
      → Revenue at risk appears in agent message: "₹52 Cr"

□ 5. Flash Sale scenario: Click [Flash Sale]  
      → RBI badge turns 🔴 RED (upiSuccessRate 98.8%)  
      → CPU tile turns red (cpuPct 94%)  
      → Agent stream shows "Circuit Breaker" and "BREACH RISK" messages (highlighted red row)

□ 6. Chart 3 (Feature Importance): upi_tps bar MUST be the tallest/leftmost  
      → Verify "★ Dominant Driver" annotation visible on upi_tps bar

□ 7. Scenario button state: While one scenario is streaming:  
      → Other buttons are dimmed (opacity-40)  
      → Active button has amber glow border

□ 8. Offline mode: Stop the backend (Ctrl+C in backend terminal)  
      → App shows "⚠️ Offline Mode" banner  
      → BackendStatus badge shows amber dot  
      → Clicking Republic Day Sale still works (simulated stream plays)  
      → Charts still render (mock data)

□ 9. Currency formatting: Verify ALL monetary figures use ₹ Crore format  
      → No "INR", no "$", no raw numbers without units

□ 10. No UTC leakage: Open DevTools → Check any API response timestamps  
       → All must be IST (+05:30) or IST-labelled strings. Zero UTC dates in UI.

