/**
 * app/dashboard/page.tsx
 * -----------------------
 * The main OVERVIEW DASHBOARD shown when the user logs in.
 *
 * This page has four sections:
 *  1. Global Platform Stats  — overall numbers across all users (predictions, reports, etc.)
 *  2. Your Stats             — numbers specific to the logged-in user
 *  3. Risk Distribution Pie  — how many predictions fall in each risk category
 *  4. Heart Age History Line — how the user's heart age changed over time
 *  5. Top Risk Factors Bar   — which health features matter most to the AI model
 *
 * All data is fetched from the backend API using React Query.
 * useQuery() handles the loading state and caches results automatically.
 */
"use client";
import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { Activity, FileText, AlertTriangle, Heart, TrendingUp, Brain, ActivitySquare, Award, Clock } from "lucide-react";
import { PieChart, Pie, Cell, ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, BarChart, Bar, CartesianGrid, Legend } from "recharts";
import api from "@/services/api";

// Colours used for the four risk levels in the pie chart:
// green = LOW, amber = MODERATE, red = HIGH, dark red = CRITICAL
const RISK_COLORS = ["#22c55e", "#f59e0b", "#ef4444", "#dc2626"];

export default function Dashboard() {
  // ── Fetch platform-wide statistics (all users combined) ─────────────────────
  // e.g. total predictions across the whole platform
  const { data: globalSummary } = useQuery({
    queryKey: ["dashboard-global-summary"],
    queryFn: () => api.get("/dashboard/global-summary").then(r => r.data),
  });

  // ── Fetch overall workspace statistics ───────────────────────────────────
  // e.g. total reports and predictions processed
  const { data: userSummary } = useQuery({
    queryKey: ["dashboard-user-summary"],
    queryFn: () => api.get("/dashboard/summary").then(r => r.data),
  });

  // ── Fetch the historical heart age data for the line chart ───────────────
  const { data: userHistory } = useQuery({
    queryKey: ["dashboard-user-history"],
    queryFn: () => api.get("/dashboard/heart-age-history").then(r => r.data),
  });

  // ── Fetch chart data (risk distribution + top risk factors) ─────────────
  const { data: charts } = useQuery({
    queryKey: ["dashboard-charts"],
    queryFn: () => api.get("/dashboard/charts").then(r => r.data.data),
  });

  // ── Stat card definitions (platform-wide) ──────────────────────────────
  // Each object describes one stat card: icon, label, value, colour.
  // Values fall back to 0 / "N/A" while data is loading.
  const globalStats = [
    { icon: Activity,      label: "Total Platform Predictions", value: globalSummary?.total_predictions || 0,                                      color: "text-primary-400", bg: "bg-primary-500/10" },
    { icon: FileText,      label: "Total Platform Reports",     value: globalSummary?.total_reports     || 0,                                      color: "text-teal-400",    bg: "bg-teal-500/10"    },
    { icon: AlertTriangle, label: "High Risk Patients",         value: globalSummary?.high_risk_patients || 0,                                     color: "text-red-400",     bg: "bg-red-500/10"     },
    { icon: Heart,         label: "Avg Platform Heart Age",     value: globalSummary?.avg_heart_age ? `${Math.round(globalSummary.avg_heart_age)}y` : "N/A", color: "text-purple-400", bg: "bg-purple-500/10" },
  ];

  // ── Stat card definitions (workspace summary) ────────────────────────────
  const userStats = [
    { icon: FileText,      label: "Total Reports",     value: userSummary?.report_count                             || 0,     color: "text-blue-400",    bg: "bg-blue-500/10"    },
    { icon: ActivitySquare,label: "Total Predictions", value: userSummary?.prediction_count                         || 0,     color: "text-emerald-400", bg: "bg-emerald-500/10" },
    { icon: AlertTriangle, label: "Latest Severity",  value: userSummary?.severity                                 || "N/A", color: "text-orange-400",  bg: "bg-orange-500/10"  },
    { icon: Heart,         label: "Latest Heart Age", value: userSummary?.heart_age ? `${userSummary.heart_age}y` : "N/A", color: "text-pink-400",    bg: "bg-pink-500/10"    },
    { icon: Award,         label: "Current Plan",     value: userSummary?.plan                                     || "FREE", color: "text-yellow-400",  bg: "bg-yellow-500/10"  },
  ];

  // ── Transform chart data for Recharts ──────────────────────────────────────

  // Pie chart: convert the object {"LOW":4,"HIGH":2} into [{name:"LOW",value:4},{name:"HIGH",value:2}]
  // Falls back to sample data if the server hasn't returned anything yet.
  const riskData = charts?.riskDistribution
    ? Object.entries(charts.riskDistribution).map(([name, value]) => ({ name, value: value as number }))
    : [{ name: "LOW", value: 4 }, { name: "MODERATE", value: 3 }, { name: "HIGH", value: 2 }, { name: "CRITICAL", value: 1 }];

  // Bar chart: top health features that the AI model says are most important
  const featureData = charts?.topRiskFactors || [
    { feature: "Age",         importance: 0.18 },
    { feature: "Cholesterol", importance: 0.15 },
    { feature: "Max HR",      importance: 0.14 },
    { feature: "Chest Pain",  importance: 0.12 },
    { feature: "Oldpeak",     importance: 0.10 },
  ];

  const historyData = userHistory?.map((entry: any) => {
    const date = new Date(entry.created_at);
    return {
      date: date.toLocaleString("en-US", { year: "numeric", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" }),
      fullDate: date.toLocaleString(),
      heartAge: entry.heart_age
    };
  }) || [];

  const paddedHistoryData = historyData.length > 0 ? [
    { date: ' ', heartAge: null },
    ...historyData,
    { date: '  ', heartAge: null }
  ] : [];

  const handleUpgradePlan = () => {
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => {
      const options = {
        key: process.env.NEXT_PUBLIC_RAZORPAY_TEST_KEY_ID || "rzp_test_SyHjz6hiVpoJzG",
        amount: 99900, // 999 INR
        currency: "INR",
        name: "CardioVision Premium",
        description: "Premium Plan Upgrade",
        image: "/Logo.jpeg",
        handler: function (response: any) {
          alert("Payment Successful! Welcome to CardioVision Premium. ID: " + response.razorpay_payment_id);
        },
        theme: {
          color: "#eab308"
        }
      };
      const rzp = new (window as any).Razorpay(options);
      rzp.open();
    };
    document.body.appendChild(script);
  };

  return (
    <div className="space-y-12">
      <div>
        <h1 className="text-3xl font-bold text-ink">Overview Dashboard</h1>
        <p className="text-ink-mute text-sm mt-2">Comprehensive overview of your cardiac health analytics and global platform metrics.</p>
      </div>

      {/* --- USER STATISTICS SECTION --- */}
      <section className="space-y-6">
        <h2 className="text-xl font-semibold text-ink border-b border-hairline-strong pb-2">Your Personal Statistics</h2>
        
        {/* User Summary Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 relative">
          {userStats.map((stat, i) => (
            <motion.div
              key={stat.label}
              className={`glass-card p-5 border border-hairline relative group ${stat.label === 'Current Plan' ? 'hover:border-yellow-500/50 cursor-pointer overflow-visible' : ''}`}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.1 }}
            >
              <div className="flex items-center justify-between mb-3">
                <div className={`w-10 h-10 rounded-xl ${stat.bg} flex items-center justify-center`}>
                  <stat.icon className={`w-5 h-5 ${stat.color}`} />
                </div>
              </div>
              <div className="text-xl lg:text-2xl font-bold text-ink truncate">{stat.value}</div>
              <div className="text-xs lg:text-sm text-ink-faint mt-1">{stat.label}</div>

              {stat.label === "Current Plan" && stat.value === "FREE" && (
                <div className="absolute top-full left-0 mt-2 w-full opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-50">
                  <button 
                    onClick={handleUpgradePlan}
                    className="w-full bg-linear-to-r from-yellow-500 to-yellow-600 hover:from-yellow-400 hover:to-yellow-500 text-ink font-bold py-3 px-4 rounded-xl shadow-lg shadow-yellow-500/20 transform transition hover:scale-105 flex items-center justify-center gap-2"
                  >
                    <Award className="w-4 h-4" /> Upgrade Plan
                  </button>
                </div>
              )}
            </motion.div>
          ))}
        </div>

        {/* User History Chart */}
        <div className="glass-card p-6 overflow-visible">
  <div className="flex items-center gap-2 mb-6">
    <Clock className="w-5 h-5 text-pink-400" />
    <h3 className="text-lg font-semibold text-ink">Your Heart Age Over Time</h3>
  </div>

  {historyData.length > 0 ? (
    <ResponsiveContainer width="100%" height={500}>
      <LineChart 
        data={paddedHistoryData} 
        margin={{ top: 20, right: 30, left: 60, bottom: 120 }}
      >
        <defs>
          <filter id="glow" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="4" result="blur" />
            <feComposite in="SourceGraphic" in2="blur" operator="over" />
          </filter>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke="#ffffff40" vertical={true} />
        <XAxis 
          dataKey="date" 
          stroke="#9ca3af" 
          fontSize={12} 
          tickLine={true} 
          axisLine={true} 
          tickMargin={15} 
          angle={-90} 
          textAnchor="end" 
          height={110} 
          label={{ 
            value: '────────────────────────── Timestamp (IST) ────────────────────────────────>',      // ← Proper dash, sits below the ticks
            position: 'bottom', 
            fill: '#9ca3af', 
            fontSize: 14, 
            offset: 60                        // ← Positive = pushes it further down
          }}
        />
        <YAxis 
          stroke="#9ca3af" 
          fontSize={13} 
          tickLine={true} 
          axisLine={true} 
          domain={[0, 'auto']} 
          tickMargin={10} 
          label={{ 
            value: '──────── Cardiac Age (Years) ────────>',  // ← Proper dash, shifted upward
            angle: -90, 
            position: 'left', 
            fill: '#9ca3af', 
            fontSize: 14, 
            dy: -140
          }}
        />
        <Tooltip 
          contentStyle={{ 
            backgroundColor: "rgba(17, 24, 39, 0.8)", 
            backdropFilter: "blur(8px)", 
            border: "1px solid rgba(255,255,255,0.1)", 
            borderRadius: "12px", 
            color: "#fff", 
            boxShadow: "0 10px 25px -5px rgba(0, 0, 0, 0.5)" 
          }}
          labelStyle={{ color: "#9ca3af", marginBottom: "4px" }}
          itemStyle={{ color: "#f472b6", fontWeight: "bold" }}
          cursor={{ stroke: 'rgba(244, 114, 182, 0.2)', strokeWidth: 2, strokeDasharray: "4 4" }}
        />
        <Legend verticalAlign="top" height={36} wrapperStyle={{ color: "#9ca3af" }} />
        <Line 
          connectNulls={true}
          type="monotone" 
          dataKey="heartAge" 
          name="Cardiac Age (Years)" 
          stroke="#f472b6" 
          strokeWidth={4} 
          style={{ filter: "url(#glow)" }}
          activeDot={{ 
            r: 6, 
            fill: "#f472b6", 
            stroke: "#1f2937", 
            strokeWidth: 2, 
            style: { filter: "url(#glow)" } 
          }} 
        />
      </LineChart>
    </ResponsiveContainer>
  ) : (
    <div className="h-[300px] flex flex-col items-center justify-center text-ink-faint space-y-3">
      <Activity className="w-12 h-12 opacity-20" />
      <p>No prediction history available yet.</p>
      <p className="text-sm">Run your first prediction to see your heart age trend over time!</p>
    </div>
  )}
</div></section>

      {/* --- GLOBAL STATISTICS SECTION --- */}
      <section className="space-y-6">
        <h2 className="text-xl font-semibold text-ink border-b border-hairline-strong pb-2">Global Platform Statistics</h2>
        
        {/* Global Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {globalStats.map((stat, i) => (
            <motion.div
              key={stat.label}
              className="glass-card p-5"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: (i * 0.1) + 0.3 }}
            >
              <div className="flex items-center justify-between mb-3">
                <div className={`w-10 h-10 rounded-xl ${stat.bg} flex items-center justify-center`}>
                  <stat.icon className={`w-5 h-5 ${stat.color}`} />
                </div>
                <TrendingUp className="w-4 h-4 text-green-400" />
              </div>
              <div className="text-2xl font-bold text-ink">{stat.value}</div>
              <div className="text-sm text-ink-faint mt-1">{stat.label}</div>
            </motion.div>
          ))}
        </div>

        {/* Global Charts Row */}
        <div className="grid lg:grid-cols-2 gap-6">
          {/* Risk Distribution */}
          <div className="glass-card p-6">
            <h3 className="text-lg font-semibold text-ink mb-4">Global Risk Distribution</h3>
            <ResponsiveContainer width="100%" height={250}>
              <PieChart>
                <Pie
                  data={riskData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={90}
                  paddingAngle={4}
                  dataKey="value"
                >
                  {riskData.map((_, i) => (
                    <Cell key={i} fill={RISK_COLORS[i % RISK_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{ backgroundColor: "#1f2937", border: "1px solid rgba(255,255,255,0.1)", borderRadius: "12px", color: "#fff" }}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="grid grid-cols-2 gap-3 mt-6">
              {riskData.map((item, i) => (
                <div key={item.name} className="flex items-center gap-2 text-sm bg-surface-2 p-2 rounded-lg">
                  <div className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: RISK_COLORS[i] }} />
                  <span className="text-ink-mute truncate">{item.name}</span>
                  <span className="text-ink font-medium ml-auto">{item.value}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Feature Importance */}
          <div className="glass-card p-6">
            <div className="flex items-center gap-2 mb-4">
              <Brain className="w-5 h-5 text-primary-400" />
              <h3 className="text-lg font-semibold text-ink">Global Top Risk Factors</h3>
            </div>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={featureData} layout="vertical" margin={{ left: 80, right: 20 }}>
                <XAxis type="number" stroke="#6b7280" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis type="category" dataKey="feature" stroke="#6b7280" fontSize={12} width={80} tickLine={false} axisLine={false} />
                <Tooltip
                  contentStyle={{ backgroundColor: "#1f2937", border: "1px solid rgba(255,255,255,0.1)", borderRadius: "12px", color: "#fff" }}
                  cursor={{ fill: 'rgba(255,255,255,0.05)' }}
                />
                <Bar dataKey="importance" name="Importance Score" fill="#3b82f6" radius={[0, 6, 6, 0]} barSize={20}>
                  {featureData.map((entry: any, index: number) => (
                    <Cell key={`cell-${index}`} fill={index % 2 === 0 ? '#3b82f6' : '#60a5fa'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>
    </div>
  );
}
