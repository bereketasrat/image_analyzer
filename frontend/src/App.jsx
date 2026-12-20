import { useState, useEffect, useMemo } from "react";

const API_URL = "http://127.0.0.1:8000/detect";

// One color per object type, so a "person" box always matches its list chip.
const PALETTE = [
  "#3b5bff",
  "#e5484d",
  "#12a594",
  "#f5a524",
  "#8e4ec6",
  "#e93d82",
  "#30a46c",
  "#0091ff",
];

const css = `
@import url("https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:wght@500;700;800&family=Figtree:wght@400;500;600&display=swap");

.ia {
  --ink: #162033;
  --muted: #5d6b82;
  --paper: #eef1f5;
  --panel: #ffffff;
  --line: #d6dce6;
  --accent: #3b5bff;
  --accent-ink: #ffffff;
  --danger: #c2352b;
  min-height: 100vh;
  box-sizing: border-box;
  padding: 40px 24px 64px;
  background: var(--paper);
  color: var(--ink);
  font-family: "Figtree", system-ui, sans-serif;
  line-height: 1.5;
}
.ia *, .ia *::before, .ia *::after { box-sizing: border-box; }
.ia-wrap { max-width: 1120px; margin: 0 auto; }

.ia-head { margin-bottom: 32px; }
.ia-title {
  margin: 0 0 8px;
  font-family: "Bricolage Grotesque", system-ui, sans-serif;
  font-weight: 800;
  font-size: clamp(2rem, 5vw, 3.25rem);
  letter-spacing: -0.03em;
  line-height: 1.05;
}
.ia-sub { margin: 0; max-width: 52ch; color: var(--muted); font-size: 1.05rem; }

.ia-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.6fr) minmax(0, 1fr);
  gap: 24px;
  align-items: start;
}
@media (max-width: 860px) { .ia-grid { grid-template-columns: 1fr; } }

.ia-stage {
  background: var(--panel);
  border: 1px solid var(--line);
  border-radius: 20px;
  padding: 16px;
}

.ia-drop {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6px;
  min-height: 360px;
  padding: 32px;
  text-align: center;
  border: 2px dashed var(--line);
  border-radius: 12px;
  cursor: pointer;
  transition: border-color 0.15s, background 0.15s;
}
.ia-drop:hover, .ia-drop.is-over { border-color: var(--accent); background: #f4f6ff; }
.ia-drop:focus-within { outline: 3px solid var(--accent); outline-offset: 2px; }
.ia-drop strong { font-family: "Bricolage Grotesque", sans-serif; font-size: 1.35rem; }
.ia-drop span { color: var(--muted); }
.ia-drop svg { width: 44px; height: 44px; color: var(--accent); margin-bottom: 8px; }
.ia-hidden { position: absolute; width: 1px; height: 1px; opacity: 0; pointer-events: none; }

.ia-frame { position: relative; width: 100%; border-radius: 12px; overflow: hidden; background: #0e1523; }
.ia-frame img { display: block; width: 100%; height: auto; }
.ia-frame svg { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; }
.ia-scan {
  position: absolute; left: 0; right: 0; height: 3px;
  background: var(--accent);
  box-shadow: 0 0 18px 4px rgba(59, 91, 255, 0.6);
  animation: ia-scan 1.4s ease-in-out infinite alternate;
}
@keyframes ia-scan { from { top: 0; } to { top: calc(100% - 3px); } }
@media (prefers-reduced-motion: reduce) { .ia-scan { animation: none; top: 50%; } }

.ia-actions { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 14px; }
.ia-btn {
  font: inherit;
  font-weight: 600;
  padding: 11px 20px;
  border-radius: 10px;
  border: 1px solid var(--ink);
  background: var(--panel);
  color: var(--ink);
  cursor: pointer;
  transition: background 0.15s, transform 0.1s;
}
.ia-btn:hover:not(:disabled) { background: #f1f3f8; }
.ia-btn:active:not(:disabled) { transform: translateY(1px); }
.ia-btn:focus-visible { outline: 3px solid var(--accent); outline-offset: 2px; }
.ia-btn:disabled { opacity: 0.5; cursor: not-allowed; }
.ia-btn.primary { background: var(--accent); border-color: var(--accent); color: var(--accent-ink); }
.ia-btn.primary:hover:not(:disabled) { background: #2e4be6; }
.ia-btn.quiet { border-color: var(--line); color: var(--muted); }

.ia-error {
  margin: 14px 0 0;
  padding: 12px 14px;
  border-radius: 10px;
  background: #fdeceb;
  border: 1px solid #f3c2bf;
  color: var(--danger);
  font-weight: 500;
}

.ia-side {
  background: var(--panel);
  border: 1px solid var(--line);
  border-radius: 20px;
  padding: 24px;
}
.ia-side h2 {
  margin: 0 0 4px;
  font-family: "Bricolage Grotesque", sans-serif;
  font-size: 1.4rem;
  letter-spacing: -0.01em;
}
.ia-empty { margin: 0; color: var(--muted); }
.ia-meta { margin: 0 0 18px; color: var(--muted); font-size: 0.95rem; word-break: break-word; }
.ia-count { font-family: "Bricolage Grotesque", sans-serif; font-size: 3rem; font-weight: 800; line-height: 1; }
.ia-count small { font-family: "Figtree", sans-serif; font-size: 1rem; font-weight: 500; color: var(--muted); margin-left: 6px; }

.ia-list { list-style: none; margin: 18px 0 0; padding: 0; display: grid; gap: 12px; }
.ia-row { display: grid; grid-template-columns: 1fr auto; gap: 4px 12px; align-items: center; }
.ia-name { display: flex; align-items: center; gap: 10px; font-weight: 600; text-transform: capitalize; }
.ia-dot { width: 12px; height: 12px; border-radius: 3px; flex: none; }
.ia-pct { font-variant-numeric: tabular-nums; color: var(--muted); font-weight: 500; }
.ia-bar { grid-column: 1 / -1; height: 6px; border-radius: 3px; background: #e6eaf1; overflow: hidden; }
.ia-bar i { display: block; height: 100%; border-radius: 3px; }
`;

function App() {
  const [file, setFile] = useState(null);
  const [image, setImage] = useState(null);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [dragging, setDragging] = useState(false);

  // Create image preview
  useEffect(() => {
    if (!file) {
      setImage(null);
      return;
    }

    const url = URL.createObjectURL(file);
    setImage(url);

    return () => URL.revokeObjectURL(url);
  }, [file]);

  // Each label gets a stable color, in order of first appearance
  const colorFor = useMemo(() => {
    const map = {};
    (result?.objects || []).forEach((o) => {
      if (!(o.label in map)) {
        map[o.label] = PALETTE[Object.keys(map).length % PALETTE.length];
      }
    });
    return (label) => map[label] || PALETTE[0];
  }, [result]);

  const chooseFile = (selected) => {
    if (selected && !selected.type.startsWith("image/")) {
      setError("That file is not an image. Choose a JPG, PNG, or WebP file.");
      return;
    }
    setFile(selected || null);
    setResult(null);
    setError("");
  };

  const handleImageChange = (event) => chooseFile(event.target.files[0]);

  const handleDrop = (event) => {
    event.preventDefault();
    setDragging(false);
    chooseFile(event.dataTransfer.files[0]);
  };

  // Send image to FastAPI
  const handleUpload = async () => {
    if (!file) {
      setError("Please select an image first.");
      return;
    }

    const formData = new FormData();
    formData.append("file", file);

    try {
      setLoading(true);
      setError("");
      setResult(null);

      const response = await fetch(API_URL, {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        throw new Error("Detection failed. Check that the backend is running.");
      }

      const data = await response.json();

      if (!Array.isArray(data.objects) || !data.width || !data.height) {
        throw new Error("Unexpected detection response.");
      }

      setResult(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Download image with bounding boxes
  const downloadResult = async () => {
    if (!file || !result) return;

    try {
      setError("");

      const bitmap = await createImageBitmap(file);
      const canvas = document.createElement("canvas");

      canvas.width = result.width;
      canvas.height = result.height;

      const ctx = canvas.getContext("2d");
      ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      bitmap.close();

      // Scale line and text size to the image so they stay readable
      const unit = Math.max(canvas.width, canvas.height) / 600;

      result.objects.forEach((object) => {
        const [x1, y1, x2, y2] = object.box;
        const color = colorFor(object.label);

        ctx.strokeStyle = color;
        ctx.lineWidth = 3 * unit;
        ctx.strokeRect(x1, y1, x2 - x1, y2 - y1);

        const label = `${object.label} ${(object.confidence * 100).toFixed(1)}%`;
        const fontSize = 14 * unit;
        ctx.font = `600 ${fontSize}px Arial`;

        const textWidth = ctx.measureText(label).width;
        const pad = 5 * unit;
        const tagHeight = fontSize + pad * 2;
        const tagY = y1 - tagHeight >= 0 ? y1 - tagHeight : y1;

        ctx.fillStyle = color;
        ctx.fillRect(x1, tagY, textWidth + pad * 2, tagHeight);

        ctx.fillStyle = "#fff";
        ctx.textBaseline = "middle";
        ctx.fillText(label, x1 + pad, tagY + tagHeight / 2);
      });

      const link = document.createElement("a");
      link.download = "detected_image.png";
      link.href = canvas.toDataURL("image/png");
      link.click();
    } catch (err) {
      setError("Could not download the result.");
    }
  };

  const reset = () => {
    setFile(null);
    setResult(null);
    setError("");
  };

  return (
    <div className="ia">
      <style>{css}</style>

      <div className="ia-wrap">
        <header className="ia-head">
          <h1 className="ia-title">Simple Image Analyzer</h1>
          <p className="ia-sub">
            Upload a photo and YOLO will find the objects in it, draw a box around each one,
            and tell you how sure it is.
          </p>
        </header>

        <div className="ia-grid">
          {/* Image stage */}
          <section className="ia-stage" aria-label="Image">
            {!image ? (
              <label
                className={`ia-drop${dragging ? " is-over" : ""}`}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragging(true);
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={handleDrop}
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <rect x="3" y="3" width="18" height="18" rx="3" />
                  <circle cx="9" cy="9" r="1.6" />
                  <path d="M21 15l-5-5L5 21" />
                </svg>
                <strong>Drop an image here</strong>
                <span>or click to choose a file</span>
                <input
                  className="ia-hidden"
                  type="file"
                  accept="image/*"
                  onChange={handleImageChange}
                  disabled={loading}
                />
              </label>
            ) : (
              <div className="ia-frame">
                <img src={image} alt="Selected" />

                {result && (
                  <svg viewBox={`0 0 ${result.width} ${result.height}`}>
                    {result.objects.map((object, index) => {
                      const [x1, y1, x2, y2] = object.box;
                      const color = colorFor(object.label);
                      const text = `${object.label} ${(object.confidence * 100).toFixed(0)}%`;
                      const fs = Math.max(result.width, result.height) / 48;
                      const tagH = fs * 1.5;
                      const tagW = text.length * fs * 0.58 + fs;
                      const tagY = y1 - tagH >= 0 ? y1 - tagH : y1;

                      return (
                        <g key={index}>
                          <rect
                            x={x1}
                            y={y1}
                            width={x2 - x1}
                            height={y2 - y1}
                            fill="none"
                            stroke={color}
                            strokeWidth="3"
                            vectorEffect="non-scaling-stroke"
                          />
                          <rect x={x1} y={tagY} width={tagW} height={tagH} fill={color} />
                          <text
                            x={x1 + fs * 0.5}
                            y={tagY + tagH / 2}
                            dominantBaseline="central"
                            fill="#fff"
                            fontSize={fs}
                            fontWeight="600"
                            fontFamily="Figtree, Arial, sans-serif"
                          >
                            {text}
                          </text>
                        </g>
                      );
                    })}
                  </svg>
                )}

                {loading && <div className="ia-scan" aria-hidden="true" />}
              </div>
            )}

            {error && (
              <p className="ia-error" role="alert">
                {error}
              </p>
            )}

            {image && (
              <div className="ia-actions">
                <button className="ia-btn primary" onClick={handleUpload} disabled={loading}>
                  {loading ? "Detecting…" : result ? "Analyze again" : "Analyze image"}
                </button>
                {result && (
                  <button className="ia-btn" onClick={downloadResult}>
                    Download result
                  </button>
                )}
                <button className="ia-btn quiet" onClick={reset} disabled={loading}>
                  Choose another image
                </button>
              </div>
            )}
          </section>

          {/* Results */}
          <aside className="ia-side" aria-live="polite">
            <h2>Detection results</h2>

            {!result ? (
              <p className="ia-empty">
                {loading
                  ? "Scanning your image…"
                  : "Objects found in your image will be listed here."}
              </p>
            ) : (
              <>
                <p className="ia-meta">
                  {result.filename} · {result.width} × {result.height} px
                </p>

                <div className="ia-count">
                  {result.objects.length}
                  <small>{result.objects.length === 1 ? "object found" : "objects found"}</small>
                </div>

                {result.objects.length === 0 ? (
                  <p className="ia-empty" style={{ marginTop: 16 }}>
                    No objects detected. Try a clearer photo with everyday items, people, or animals.
                  </p>
                ) : (
                  <ul className="ia-list">
                    {result.objects.map((object, index) => {
                      const pct = object.confidence * 100;
                      const color = colorFor(object.label);

                      return (
                        <li key={index} className="ia-row">
                          <span className="ia-name">
                            <span className="ia-dot" style={{ background: color }} />
                            {object.label}
                          </span>
                          <span className="ia-pct">{pct.toFixed(1)}%</span>
                          <span className="ia-bar">
                            <i style={{ width: `${pct}%`, background: color }} />
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </>
            )}
          </aside>
        </div>
      </div>
    </div>
  );
}

export default App;