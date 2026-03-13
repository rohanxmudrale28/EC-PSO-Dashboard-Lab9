import { useState, useCallback } from "react";
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, Legend, ResponsiveContainer
} from "recharts";

// ─── Color Palette ───────────────────────────────────────────────────────────
const COLORS = {
  global: "#00f5d4",
  basic:  "#f72585",
  bg:     "#0a0a0f",
  card:   "#12121a",
  border: "#1e1e2e",
  text:   "#e2e8f0",
  muted:  "#64748b",
};

// ─── Custom Tooltip ───────────────────────────────────────────────────────────
const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    return (
      <div style={{
        background: "#1a1a2e",
        border: `1px solid ${COLORS.border}`,
        borderRadius: 8,
        padding: "10px 14px",
        fontSize: 13,
      }}>
        <p style={{ color: COLORS.muted, marginBottom: 6 }}>Iter {label}</p>
        {payload.map((p) => (
          <p key={p.name} style={{ color: p.color, margin: "2px 0" }}>
            {p.name}: <strong>{p.value.toExponential(3)}</strong>
          </p>
        ))}
      </div>
    );
  }
  return null;
};

// ─── Slider Component ─────────────────────────────────────────────────────────
const Slider = ({ label, name, min, max, step, value, onChange, description }) => (
  <div style={{ marginBottom: 20 }}>
    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
      <span style={{ color: COLORS.text, fontWeight: 600, fontSize: 14 }}>{label}</span>
      <span style={{
        color: COLORS.global,
        fontFamily: "monospace",
        background: "#0d2d26",
        padding: "2px 10px",
        borderRadius: 4,
        fontSize: 14,
      }}>{value}</span>
    </div>
    <input
      type="range"
      min={min} max={max} step={step} value={value}
      onChange={(e) => onChange(name, parseFloat(e.target.value))}
      style={{ width: "100%", accentColor: COLORS.global, cursor: "pointer" }}
    />
    <p style={{ color: COLORS.muted, fontSize: 12, margin: "4px 0 0" }}>{description}</p>
  </div>
);

// ─── Stat Card ────────────────────────────────────────────────────────────────
const StatCard = ({ label, value, color, sub }) => (
  <div style={{
    background: COLORS.card,
    border: `1px solid ${COLORS.border}`,
    borderRadius: 10,
    padding: "16px 20px",
    flex: 1,
    minWidth: 140,
  }}>
    <p style={{ color: COLORS.muted, fontSize: 12, marginBottom: 6, letterSpacing: "0.05em" }}>
      {label.toUpperCase()}
    </p>
    <p style={{ color: color, fontSize: 22, fontWeight: 700, fontFamily: "monospace" }}>
      {value}
    </p>
    {sub && <p style={{ color: COLORS.muted, fontSize: 11, marginTop: 4 }}>{sub}</p>}
  </div>
);

// ─── Main App ─────────────────────────────────────────────────────────────────
export default function App() {
  const [params, setParams] = useState({
    n_particles: 30,
    max_iter: 100,
    w: 0.5,
    c1: 1.5,
    c2: 1.5,
  });
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleChange = useCallback((name, value) => {
    setParams((prev) => ({ ...prev, [name]: value }));
  }, []);

  const runPSO = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("http://localhost:8000/run", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(params),
      });
      if (!res.ok) throw new Error("Server error");
      const data = await res.json();
      setResults(data);
    } catch (err) {
      setError("⚠️ Could not connect to backend. Make sure Flask is running on port 5000.");
    } finally {
      setLoading(false);
    }
  };

  // Build chart data
  const chartData = results
    ? results.global_best.convergence.map((val, i) => ({
        iter: i + 1,
        "Global Best PSO": val,
        "Basic PSO": results.basic_pso.convergence[i],
      }))
    : [];

  return (
    <div style={{
      minHeight: "100vh",
      background: COLORS.bg,
      color: COLORS.text,
      fontFamily: "'Segoe UI', system-ui, sans-serif",
      padding: "0 0 60px",
    }}>
      {/* ── Header ── */}
      <header style={{
        background: "linear-gradient(135deg, #0d1117 0%, #12121a 100%)",
        borderBottom: `1px solid ${COLORS.border}`,
        padding: "28px 40px",
        display: "flex",
        alignItems: "center",
        gap: 16,
      }}>
        <div style={{
          width: 42, height: 42,
          background: "linear-gradient(135deg, #00f5d4, #7209b7)",
          borderRadius: 10,
          display: "flex", alignItems: "center", justifyContent: "center",
          fontSize: 20,
        }}>🐝</div>
        <div>
          <h1 style={{ margin: 0, fontSize: 22, fontWeight: 700, letterSpacing: "-0.02em" }}>
            PSO Visualizer
          </h1>
          <p style={{ margin: 0, color: COLORS.muted, fontSize: 13 }}>
            Particle Swarm Optimization — Lab 9
          </p>
        </div>
      </header>

      <div style={{ maxWidth: 1200, margin: "0 auto", padding: "40px 24px" }}>
        <div style={{ display: "flex", gap: 32, flexWrap: "wrap" }}>

          {/* ── Left Panel: Controls ── */}
          <div style={{
            width: 300,
            flexShrink: 0,
            background: COLORS.card,
            border: `1px solid ${COLORS.border}`,
            borderRadius: 16,
            padding: 28,
          }}>
            <h2 style={{ margin: "0 0 24px", fontSize: 15, fontWeight: 700, color: COLORS.muted, letterSpacing: "0.1em" }}>
              PARAMETERS
            </h2>

            <Slider
              label="Particles"
              name="n_particles"
              min={5} max={100} step={5}
              value={params.n_particles}
              onChange={handleChange}
              description="Number of particles in the swarm"
            />
            <Slider
              label="Iterations"
              name="max_iter"
              min={10} max={500} step={10}
              value={params.max_iter}
              onChange={handleChange}
              description="Maximum optimization iterations"
            />
            <Slider
              label="Inertia Weight (w)"
              name="w"
              min={0.1} max={1.0} step={0.05}
              value={params.w}
              onChange={handleChange}
              description="Controls velocity persistence (momentum)"
            />
            <Slider
              label="Cognitive Coeff (c1)"
              name="c1"
              min={0.5} max={3.0} step={0.1}
              value={params.c1}
              onChange={handleChange}
              description="Pull toward particle's own best position"
            />
            <Slider
              label="Social Coeff (c2)"
              name="c2"
              min={0.5} max={3.0} step={0.1}
              value={params.c2}
              onChange={handleChange}
              description="Pull toward global/local best position"
            />

            <button
              onClick={runPSO}
              disabled={loading}
              style={{
                width: "100%",
                marginTop: 8,
                padding: "14px",
                background: loading
                  ? "#1e2d2a"
                  : "linear-gradient(135deg, #00f5d4, #00b8a0)",
                color: loading ? COLORS.muted : "#0a1a18",
                border: "none",
                borderRadius: 10,
                fontWeight: 700,
                fontSize: 15,
                cursor: loading ? "not-allowed" : "pointer",
                letterSpacing: "0.03em",
                transition: "all 0.2s",
              }}
            >
              {loading ? "⏳  Running..." : "▶  Run PSO"}
            </button>

            {error && (
              <div style={{
                marginTop: 14,
                background: "#2a0d0d",
                border: "1px solid #5a1a1a",
                borderRadius: 8,
                padding: "10px 12px",
                fontSize: 12,
                color: "#ff6b6b",
                lineHeight: 1.5,
              }}>{error}</div>
            )}
          </div>

          {/* ── Right Panel: Results ── */}
          <div style={{ flex: 1, minWidth: 0 }}>

            {/* Stats Row */}
            {results && (
              <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginBottom: 24 }}>
                <StatCard
                  label="Global Best Score"
                  value={results.global_best.score.toExponential(4)}
                  color={COLORS.global}
                  sub={`Position: [${results.global_best.position.map(v => v.toFixed(4)).join(", ")}]`}
                />
                <StatCard
                  label="Global Best Time"
                  value={`${results.global_best.time}s`}
                  color={COLORS.global}
                />
                <StatCard
                  label="Basic PSO Score"
                  value={results.basic_pso.score.toExponential(4)}
                  color={COLORS.basic}
                  sub={`Position: [${results.basic_pso.position.map(v => v.toFixed(4)).join(", ")}]`}
                />
                <StatCard
                  label="Basic PSO Time"
                  value={`${results.basic_pso.time}s`}
                  color={COLORS.basic}
                />
              </div>
            )}

            {/* Chart */}
            <div style={{
              background: COLORS.card,
              border: `1px solid ${COLORS.border}`,
              borderRadius: 16,
              padding: 28,
            }}>
              <h2 style={{ margin: "0 0 24px", fontSize: 16, fontWeight: 700 }}>
                Convergence Curve
                <span style={{ color: COLORS.muted, fontWeight: 400, fontSize: 13, marginLeft: 10 }}>
                  Objective Value vs Iteration
                </span>
              </h2>

              {results ? (
                <ResponsiveContainer width="100%" height={380}>
                  <LineChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e1e2e" />
                    <XAxis
                      dataKey="iter"
                      stroke={COLORS.muted}
                      tick={{ fill: COLORS.muted, fontSize: 12 }}
                      label={{ value: "Iterations", position: "insideBottom", fill: COLORS.muted, dy: 12 }}
                    />
                    <YAxis
                      stroke={COLORS.muted}
                      tick={{ fill: COLORS.muted, fontSize: 12 }}
                      tickFormatter={(v) => v.toExponential(1)}
                      label={{ value: "Objective Value", angle: -90, position: "insideLeft", fill: COLORS.muted, dx: -8 }}
                    />
                    <Tooltip content={<CustomTooltip />} />
                    <Legend
                      wrapperStyle={{ paddingTop: 20, color: COLORS.text }}
                    />
                    <Line
                      type="monotone"
                      dataKey="Global Best PSO"
                      stroke={COLORS.global}
                      dot={false}
                      strokeWidth={2.5}
                    />
                    <Line
                      type="monotone"
                      dataKey="Basic PSO"
                      stroke={COLORS.basic}
                      dot={false}
                      strokeWidth={2.5}
                      strokeDasharray="6 3"
                    />
                  </LineChart>
                </ResponsiveContainer>
              ) : (
                <div style={{
                  height: 380,
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  color: COLORS.muted,
                  gap: 12,
                }}>
                  <span style={{ fontSize: 48 }}>📈</span>
                  <p style={{ margin: 0, fontSize: 15 }}>
                    Adjust parameters and click <strong style={{ color: COLORS.global }}>Run PSO</strong> to see the convergence chart
                  </p>
                </div>
              )}
            </div>

            {/* Algorithm Info */}
            <div style={{
              display: "flex",
              gap: 16,
              marginTop: 24,
              flexWrap: "wrap",
            }}>
              <div style={{
                flex: 1, minWidth: 220,
                background: COLORS.card,
                border: `1px solid ${COLORS.border}`,
                borderLeft: `3px solid ${COLORS.global}`,
                borderRadius: 10,
                padding: "16px 20px",
              }}>
                <h3 style={{ margin: "0 0 8px", fontSize: 14, color: COLORS.global }}>🔹 Global Best PSO</h3>
                <p style={{ margin: 0, fontSize: 13, color: COLORS.muted, lineHeight: 1.6 }}>
                  All particles share a single global best position. Faster convergence, but may get stuck in local optima.
                </p>
              </div>
              <div style={{
                flex: 1, minWidth: 220,
                background: COLORS.card,
                border: `1px solid ${COLORS.border}`,
                borderLeft: `3px solid ${COLORS.basic}`,
                borderRadius: 10,
                padding: "16px 20px",
              }}>
                <h3 style={{ margin: "0 0 8px", fontSize: 14, color: COLORS.basic }}>🔸 Basic PSO (Local Best)</h3>
                <p style={{ margin: 0, fontSize: 13, color: COLORS.muted, lineHeight: 1.6 }}>
                  Each particle follows a randomly chosen neighbor's best position. Slower but more exploratory.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
