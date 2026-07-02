import React, { useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  Cell,
  LabelList,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
} from "recharts";
import "./styles.css";

const DEFAULT_CATEGORIES = [
  { id: "housing", name: "Housing", value: 1200, color: "#2f80ed" },
  { id: "food", name: "Food", value: 420, color: "#27ae60" },
  { id: "travel", name: "Travel", value: 260, color: "#f2994a" },
];

const STORAGE_KEY = "pie-chart-dashboard-categories";

const COLOR_POOL = [
  "#2f80ed",
  "#27ae60",
  "#f2994a",
  "#eb5757",
  "#9b51e0",
  "#00a6a6",
  "#d97904",
  "#4f5d75",
  "#b83b5e",
  "#118ab2",
];

function makeId() {
  return `category-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function randomColor() {
  return COLOR_POOL[Math.floor(Math.random() * COLOR_POOL.length)];
}

function parseValue(value) {
  const numericValue = Number(value);
  return Number.isFinite(numericValue) ? Math.max(0, numericValue) : 0;
}

function loadSavedCategories() {
  try {
    const savedCategories = window.localStorage.getItem(STORAGE_KEY);
    if (!savedCategories) {
      return DEFAULT_CATEGORIES;
    }

    const parsedCategories = JSON.parse(savedCategories);
    return Array.isArray(parsedCategories) ? parsedCategories : DEFAULT_CATEGORIES;
  } catch {
    return DEFAULT_CATEGORIES;
  }
}

function saveCategories(categories) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(categories));
  } catch {
    // Ignore storage failures so the dashboard remains fully usable in memory.
  }
}

function App() {
  const [categories, setCategories] = useState(loadSavedCategories);

  useEffect(() => {
    saveCategories(categories);
  }, [categories]);

  const total = useMemo(
    () => categories.reduce((sum, category) => sum + parseValue(category.value), 0),
    [categories],
  );

  const chartData = useMemo(
    () =>
      categories.map((category) => ({
        ...category,
        value: parseValue(category.value),
        percentage: total > 0 ? (parseValue(category.value) / total) * 100 : 0,
      })),
    [categories, total],
  );

  function updateCategory(id, field, value) {
    setCategories((currentCategories) =>
      currentCategories.map((category) =>
        category.id === id
          ? {
              ...category,
              [field]: field === "value" ? parseValue(value) : value,
            }
          : category,
      ),
    );
  }

  function stepValue(id, direction) {
    setCategories((currentCategories) =>
      currentCategories.map((category) =>
        category.id === id
          ? {
              ...category,
              value: Math.max(0, parseValue(category.value) + direction),
            }
          : category,
      ),
    );
  }

  function addCategory() {
    setCategories((currentCategories) => [
      ...currentCategories,
      {
        id: makeId(),
        name: `Category ${currentCategories.length + 1}`,
        value: 100,
        color: randomColor(),
      },
    ]);
  }

  function deleteCategory(id) {
    setCategories((currentCategories) =>
      currentCategories.filter((category) => category.id !== id),
    );
  }

  function resetCategories() {
    setCategories(DEFAULT_CATEGORIES);
  }

  return (
    <main className="app-shell">
      <section className="app-heading">
        <div>
          <p className="eyebrow">Live chart editor</p>
          <h1>Pie Chart Studio</h1>
        </div>
        <button className="secondary-button" type="button" onClick={resetCategories}>
          Reset
        </button>
      </section>

      <section className="workspace" aria-label="Pie chart builder">
        <ChartPanel data={chartData} total={total} />
        <ControlsPanel
          categories={categories}
          chartData={chartData}
          total={total}
          onAdd={addCategory}
          onDelete={deleteCategory}
          onStep={stepValue}
          onUpdate={updateCategory}
        />
      </section>
    </main>
  );
}

function ChartPanel({ data, total }) {
  return (
    <section className="card chart-card" aria-label="Pie chart preview">
      <div className="card-header">
        <div>
          <h2>Preview</h2>
          <p>Total value: {formatNumber(total)}</p>
        </div>
      </div>

      <div className="chart-wrap">
        {total > 0 ? (
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Tooltip
                formatter={(value, _name, props) => [
                  `${formatNumber(value)} (${props.payload.percentage.toFixed(1)}%)`,
                  props.payload.name || "Untitled",
                ]}
              />
              <Pie
                data={data}
                dataKey="value"
                nameKey="name"
                cx="50%"
                cy="50%"
                innerRadius="48%"
                outerRadius="82%"
                paddingAngle={2}
                animationDuration={350}
                isAnimationActive
              >
                <LabelList content={<PercentageLabel />} />
                {data.map((entry) => (
                  <Cell key={entry.id} fill={entry.color} stroke="#ffffff" strokeWidth={2} />
                ))}
              </Pie>
            </PieChart>
          </ResponsiveContainer>
        ) : (
          <div className="empty-state">
            <strong>No chart to show yet</strong>
            <span>Add a value above 0 to bring the pie chart to life.</span>
          </div>
        )}
      </div>
    </section>
  );
}

function PercentageLabel({ cx, cy, midAngle, innerRadius, outerRadius, payload }) {
  if (!payload?.percentage || payload.percentage < 3) {
    return null;
  }

  const radius = innerRadius + (outerRadius - innerRadius) * 0.55;
  const angle = (-midAngle * Math.PI) / 180;
  const x = cx + radius * Math.cos(angle);
  const y = cy + radius * Math.sin(angle);

  return (
    <text
      className="slice-label"
      x={x}
      y={y}
      dominantBaseline="central"
      textAnchor="middle"
    >
      {payload.percentage.toFixed(1)}%
    </text>
  );
}

function ControlsPanel({
  categories,
  chartData,
  total,
  onAdd,
  onDelete,
  onStep,
  onUpdate,
}) {
  return (
    <section className="controls-column">
      <div className="card editor-card">
        <div className="card-header row-header">
          <div>
            <h2>Categories</h2>
            <p>{categories.length} active categories</p>
          </div>
          <button className="primary-button" type="button" onClick={onAdd}>
            + Add Category
          </button>
        </div>

        <div className="category-list">
          {categories.map((category) => (
            <CategoryRow
              key={category.id}
              category={category}
              onDelete={onDelete}
              onStep={onStep}
              onUpdate={onUpdate}
            />
          ))}
        </div>
      </div>

      <Legend data={chartData} total={total} />
    </section>
  );
}

function CategoryRow({ category, onDelete, onStep, onUpdate }) {
  return (
    <article className="category-row">
      <input
        aria-label="Category color"
        className="color-input"
        type="color"
        value={category.color}
        onChange={(event) => onUpdate(category.id, "color", event.target.value)}
      />

      <label className="field name-field">
        <span>Name</span>
        <input
          type="text"
          value={category.name}
          onChange={(event) => onUpdate(category.id, "name", event.target.value)}
        />
      </label>

      <label className="field value-field">
        <span>Value</span>
        <div className="number-control">
          <button type="button" onClick={() => onStep(category.id, -1)} aria-label="Decrease value">
            -
          </button>
          <input
            min="0"
            step="1"
            type="number"
            value={category.value}
            onChange={(event) => onUpdate(category.id, "value", event.target.value)}
          />
          <button type="button" onClick={() => onStep(category.id, 1)} aria-label="Increase value">
            +
          </button>
        </div>
      </label>

      <button
        className="delete-button"
        type="button"
        onClick={() => onDelete(category.id)}
        aria-label={`Delete ${category.name || "category"}`}
      >
        Delete
      </button>
    </article>
  );
}

function Legend({ data, total }) {
  return (
    <section className="card legend-card" aria-label="Pie chart legend">
      <div className="card-header">
        <div>
          <h2>Legend</h2>
          <p>{total > 0 ? "Percentages update instantly" : "Waiting for values"}</p>
        </div>
      </div>

      <div className="legend-list">
        {data.map((category) => (
          <div className="legend-item" key={category.id}>
            <span className="swatch" style={{ backgroundColor: category.color }} />
            <span className="legend-name">{category.name || "Untitled"}</span>
            <span className="legend-value">{formatNumber(category.value)}</span>
            <span className="legend-percent">{category.percentage.toFixed(1)}%</span>
          </div>
        ))}
      </div>
    </section>
  );
}

function formatNumber(value) {
  return new Intl.NumberFormat("en-US", {
    maximumFractionDigits: 2,
  }).format(value);
}

createRoot(document.getElementById("root")).render(<App />);
