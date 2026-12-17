import React from 'react';
import {
  Activity,
  BarChart3,
  CheckCircle2,
  Clock,
  GitPullRequest,
  Layers,
  Terminal,
} from 'lucide-react';

const SPRINT_TASKS = [
  {
    id: 'ENG-1042',
    title: 'Migrate telemetry ingestion pipeline to batch v3',
    owner: 'A. Sharma',
    points: 5,
    status: 'Deployed',
    tone: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
  {
    id: 'ENG-1045',
    title: 'Optimize WebGL canvas offscreen buffer allocation',
    owner: 'R. Verma',
    points: 8,
    status: 'In Review',
    tone: 'bg-blue-50 text-blue-700 border-blue-200',
  },
  {
    id: 'ENG-1048',
    title: 'Reduce P95 auth token refresh latency under load',
    owner: 'M. Patel',
    points: 5,
    status: 'In Progress',
    tone: 'bg-amber-50 text-amber-700 border-amber-200',
  },
  {
    id: 'ENG-1051',
    title: 'Add automated regression suite for Q4 billing exports',
    owner: 'K. Nair',
    points: 3,
    status: 'Deployed',
    tone: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
  {
    id: 'ENG-1054',
    title: 'Audit Redis cache eviction policy for session store',
    owner: 'S. Iyer',
    points: 5,
    status: 'In Review',
    tone: 'bg-blue-50 text-blue-700 border-blue-200',
  },
];

export function BossWorkspaceDashboard({ onDismiss }) {
  return (
    <div className="fixed inset-0 z-[100] bg-[#f8fafc] text-slate-800 overflow-y-auto font-sans">
      {/* Top Workspace Header */}
      <header className="border-b border-slate-200 bg-white px-6 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-slate-900 text-white">
            <BarChart3 className="w-4 h-4" />
          </div>
          <div>
            <div className="text-sm font-bold text-slate-900">
              Q4 Sprint Metrics — Engineering Workspace
            </div>
            <div className="text-xs text-slate-500">
              Core Platform / Sprint 14 · Updated 2 mins ago
            </div>
          </div>
        </div>

        <button
          onClick={onDismiss}
          className="px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-medium text-slate-600 cursor-pointer transition"
        >
          Sync View (Esc / B)
        </button>
      </header>

      <main className="max-w-6xl mx-auto p-6 space-y-6">
        {/* KPI Row */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-xs">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>Sprint Velocity</span>
              <Activity className="w-4 h-4 text-blue-600" />
            </div>
            <div className="mt-2 text-2xl font-bold text-slate-900">42 pts</div>
            <div className="mt-1 text-xs text-emerald-600 font-medium">+8.4% vs Sprint 13</div>
          </div>

          <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-xs">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>PRs Merged</span>
              <GitPullRequest className="w-4 h-4 text-indigo-600" />
            </div>
            <div className="mt-2 text-2xl font-bold text-slate-900">18</div>
            <div className="mt-1 text-xs text-slate-500">Avg review time: 1.4h</div>
          </div>

          <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-xs">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>CI Pass Rate</span>
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            </div>
            <div className="mt-2 text-2xl font-bold text-slate-900">99.4%</div>
            <div className="mt-1 text-xs text-slate-500">164 / 165 pipelines green</div>
          </div>

          <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-xs">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>API P95 Latency</span>
              <Clock className="w-4 h-4 text-amber-600" />
            </div>
            <div className="mt-2 text-2xl font-bold text-slate-900">118 ms</div>
            <div className="mt-1 text-xs text-emerald-600 font-medium">-12 ms since v3.2</div>
          </div>
        </div>

        {/* Sprint Table & Code Status */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 rounded-xl bg-white border border-slate-200 shadow-xs overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <Layers className="w-4 h-4 text-slate-500" />
                Active Sprint Deliverables
              </div>
              <span className="text-xs text-slate-500">Q4 Cycle · 5 items</span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="bg-slate-50 text-slate-500 text-xs uppercase border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-2.5 font-semibold">Key</th>
                    <th className="px-4 py-2.5 font-semibold">Summary</th>
                    <th className="px-4 py-2.5 font-semibold">Owner</th>
                    <th className="px-4 py-2.5 font-semibold">Pts</th>
                    <th className="px-4 py-2.5 font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {SPRINT_TASKS.map((task) => (
                    <tr key={task.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3 font-mono text-xs text-slate-600 font-semibold">
                        {task.id}
                      </td>
                      <td className="px-4 py-3 text-slate-800 font-medium">{task.title}</td>
                      <td className="px-4 py-3 text-slate-600">{task.owner}</td>
                      <td className="px-4 py-3 text-slate-600 tabular-nums">{task.points}</td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-block px-2 py-0.5 rounded-md border text-xs font-medium ${task.tone}`}
                        >
                          {task.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Code-style Status Card */}
          <div className="rounded-xl bg-white border border-slate-200 shadow-xs p-5 space-y-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
              <Terminal className="w-4 h-4 text-slate-500" />
              Cluster Telemetry
            </div>
            <pre className="p-3.5 rounded-lg bg-slate-900 text-slate-200 text-xs font-mono leading-relaxed overflow-x-auto">
{`service: metrics-api-prod
region:  us-east-1
build:   #4812 (main)
uptime:  99.98%
workers: 12 / 12 healthy
queue:   0 pending jobs`}
            </pre>
            <div className="text-xs text-slate-500 leading-relaxed">
              Scheduled maintenance window completed with zero packet loss across all edge nodes.
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

export function MiniWindowWorkspaceBackdrop() {
  return (
    <div className="fixed inset-0 z-0 bg-[#f1f5f9] text-slate-700 p-6 pointer-events-none">
      <div className="max-w-5xl mx-auto space-y-4 opacity-80">
        <div className="flex items-center justify-between border-b border-slate-300 pb-3">
          <div className="text-sm font-bold text-slate-800">
            Q4 Sprint Metrics — Compact View
          </div>
          <div className="text-xs text-slate-500">us-east-1 · 99.98% uptime</div>
        </div>
        <div className="grid grid-cols-3 gap-4">
          <div className="p-4 rounded-xl bg-white border border-slate-200">
            <div className="text-xs text-slate-500">Velocity</div>
            <div className="text-xl font-bold text-slate-900 mt-1">42 pts</div>
          </div>
          <div className="p-4 rounded-xl bg-white border border-slate-200">
            <div className="text-xs text-slate-500">Merged PRs</div>
            <div className="text-xl font-bold text-slate-900 mt-1">18</div>
          </div>
          <div className="p-4 rounded-xl bg-white border border-slate-200">
            <div className="text-xs text-slate-500">CI Status</div>
            <div className="text-xl font-bold text-emerald-600 mt-1">99.4%</div>
          </div>
        </div>
      </div>
    </div>
  );
}
