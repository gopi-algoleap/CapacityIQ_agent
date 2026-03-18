import React from "react";

function Dashboard() {
  return (
    <div className="space-y-3">
      <h2 className="text-sm font-semibold text-slate-200">
        Live KPI Tiles (Stub)
      </h2>
      <div className="grid gap-2">
        <div className="rounded-md border border-slate-800 bg-slate-900/60 p-3 text-xs">
          <div className="text-slate-400">UPI TPS</div>
          <div className="text-lg font-semibold text-slate-50">—</div>
        </div>
        <div className="rounded-md border border-slate-800 bg-slate-900/60 p-3 text-xs">
          <div className="text-slate-400">CPU / Memory</div>
          <div className="text-lg font-semibold text-slate-50">—</div>
        </div>
        <div className="rounded-md border border-slate-800 bg-slate-900/60 p-3 text-xs">
          <div className="text-slate-400">₹ Revenue / min</div>
          <div className="text-lg font-semibold text-slate-50">—</div>
        </div>
        <div className="rounded-md border border-slate-800 bg-slate-900/60 p-3 text-xs">
          <div className="text-slate-400">RBI Status</div>
          <div className="text-lg font-semibold text-emerald-400">🟢 GREEN</div>
        </div>
      </div>
    </div>
  );
}

export default Dashboard;

