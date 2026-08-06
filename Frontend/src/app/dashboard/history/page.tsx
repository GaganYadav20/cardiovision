/**
 * app/dashboard/history/page.tsx
 * -------------------------------
 * The HISTORY page displaying a table of all past predictions.
 *
 * This component fetches a list of past predictions from `/predictions/history`
 * and renders them in a styled data table. Each row shows:
 *  - The date/time of the prediction
 *  - The name/title given to the prediction
 *  - The AI model used (e.g. Random Forest, XGBoost)
 *  - A coloured badge showing the Risk Category (LOW, MODERATE, HIGH, CRITICAL)
 *
 * Clicking the "Eye" icon on any row redirects the user to the detailed
 * prediction results page (`/dashboard/prediction/[id]`).
 */
"use client";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Search, Filter, Download, Trash2, Eye, Calendar, Cpu } from "lucide-react";
import api from "@/services/api";
import { formatDateTime, getRiskBadgeClass } from "@/lib/utils";

export default function History() {
  const router = useRouter();
  const [page, setPage] = useState(0);
  const [search, setSearch] = useState("");

  const { data: responseData, isLoading } = useQuery({
    queryKey: ["prediction-history", page],
    queryFn: () => api.get(`/predictions/history`).then(r => r.data.data),
  });

  const predictions = Array.isArray(responseData) ? responseData : [];
  const totalPages = 1; // Temporarily hardcoded until backend adds pagination

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-ink">Prediction History</h1>
          <p className="text-ink-mute text-sm mt-1">View and manage your past predictions</p>
        </div>
        <button title="Export CSV" aria-label="Export CSV" className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-surface-2 text-ink-mute-2 hover:text-ink border border-hairline transition-colors text-sm">
          <Download className="w-4 h-4" /> Export CSV
        </button>
      </div>

      {/* Search */}
      <div className="flex gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-ink-faint" />
          <input
            id="search"
            name="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search predictions..."
            className="w-full pl-12 pr-4 py-3 rounded-xl bg-surface-2 border border-hairline text-ink placeholder-gray-500 focus:border-primary-500 outline-none transition-all"
          />
        </div>
        <button title="Filters" aria-label="Filters" className="flex items-center gap-2 px-4 py-3 rounded-xl bg-surface-2 border border-hairline text-ink-mute hover:text-ink transition-colors">
          <Filter className="w-4 h-4" /> Filters
        </button>
      </div>

      {/* Table */}
      <div className="glass-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-hairline">
                <th className="text-left text-xs font-medium text-ink-faint uppercase px-6 py-4">Date</th>
                <th className="text-left text-xs font-medium text-ink-faint uppercase px-6 py-4">Model</th>
                <th className="text-left text-xs font-medium text-ink-faint uppercase px-6 py-4">Risk Score</th>
                <th className="text-left text-xs font-medium text-ink-faint uppercase px-6 py-4">Category</th>
                <th className="text-left text-xs font-medium text-ink-faint uppercase px-6 py-4">Heart Age</th>
                <th className="text-left text-xs font-medium text-ink-faint uppercase px-6 py-4">Confidence</th>
                <th className="text-right text-xs font-medium text-ink-faint uppercase px-6 py-4">Actions</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr><td colSpan={7} className="text-center py-12 text-ink-faint">Loading...</td></tr>
              ) : predictions.length === 0 ? (
                <tr><td colSpan={7} className="text-center py-12 text-ink-faint">No predictions yet. Upload a report to get started.</td></tr>
              ) : (
                predictions.map((pred: any) => (
                  <motion.tr
                    key={pred.id}
                    className="border-b border-white/3 hover:bg-white/2 transition-colors cursor-pointer"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    onClick={() => router.push(`/dashboard/prediction/${pred.id}`)}
                  >
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2 text-sm text-ink-mute-2">
                        <Calendar className="w-4 h-4 text-ink-faint" />
                        {formatDateTime(pred.createdAt)}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2 text-sm text-ink-mute-2">
                        <Cpu className="w-4 h-4 text-primary-400" />
                        {pred.modelUsed ? pred.modelUsed.replace(/_/g, " ") : "Unknown"}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className="text-sm font-medium text-ink">
                        {pred.riskScore ? (parseFloat(pred.riskScore) * 100).toFixed(1) : "0.0"}%
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-3 py-1 rounded-full text-xs font-medium ${getRiskBadgeClass(pred.riskCategory || "UNKNOWN")}`}>
                        {pred.riskCategory || "N/A"}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-ink-mute-2">{pred.heartAge ? `${pred.heartAge}y` : "N/A"}</td>
                    <td className="px-6 py-4 text-sm text-ink-mute-2">
                      {pred.confidenceScore ? (parseFloat(pred.confidenceScore) * 100).toFixed(1) : "0.0"}%
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button
                        onClick={(e) => { e.stopPropagation(); router.push(`/dashboard/prediction/${pred.id}`); }}
                        title="View Analysis"
                        aria-label="View Analysis"
                        className="p-2 text-ink-mute hover:text-primary-400 transition-colors"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                    </td>
                  </motion.tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between px-6 py-4 border-t border-hairline">
            <span className="text-sm text-ink-faint">Page {page + 1} of {totalPages}</span>
            <div className="flex gap-2">
              <button
                onClick={() => setPage(p => Math.max(0, p - 1))}
                disabled={page === 0}
                className="px-4 py-2 rounded-lg bg-surface-3 text-sm text-ink-mute-2 disabled:opacity-50"
              >Previous</button>
              <button
                onClick={() => setPage(p => Math.min(totalPages - 1, p + 1))}
                disabled={page >= totalPages - 1}
                className="px-4 py-2 rounded-lg bg-surface-3 text-sm text-ink-mute-2 disabled:opacity-50"
              >Next</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
