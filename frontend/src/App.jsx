import { useState, useEffect } from "react";

function App() {
  const [file, setFile] = useState(null);
  const [image, setImage] = useState(null);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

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

  // Handle image selection
  const handleImageChange = (event) => {
    setFile(event.target.files[0] || null);
    setResult(null);
    setError("");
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

      const response = await fetch(
        "http://127.0.0.1:8000/detect",
        {
          method: "POST",
          body: formData,
        }
      );

      if (!response.ok) {
        throw new Error("Image detection failed.");
      }

      const data = await response.json();

      if (
        !Array.isArray(data.objects) ||
        !data.width ||
        !data.height
      ) {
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

      ctx.drawImage(
        bitmap,
        0,
        0,
        canvas.width,
        canvas.height
      );

      bitmap.close();

      result.objects.forEach((object) => {
        const [x1, y1, x2, y2] = object.box;

        ctx.strokeStyle = "lime";
        ctx.lineWidth = 4;

        ctx.strokeRect(
          x1,
          y1,
          x2 - x1,
          y2 - y1
        );

        const label =
          `${object.label} ${(object.confidence * 100).toFixed(1)}%`;

        ctx.font = "24px Arial";
        ctx.strokeStyle = "black";
        ctx.lineWidth = 3;
        ctx.strokeText(label, x1 + 5, y1 + 28);

        ctx.fillStyle = "lime";
        ctx.fillText(label, x1 + 5, y1 + 28);
      });

      const link = document.createElement("a");
      link.download = "detected_image.png";
      link.href = canvas.toDataURL("image/png");
      link.click();
    } catch (err) {
      setError("Could not download the result.");
    }
  };

  return (
    <div>
      <h1>Simple Image Analyzer</h1>

      <p>Upload an image to detect objects using YOLO.</p>

      <input
        type="file"
        accept="image/*"
        onChange={handleImageChange}
        disabled={loading}
      />

      <p>
        <button
          onClick={handleUpload}
          disabled={loading}
        >
          {loading ? "Detecting..." : "Analyze Image"}
        </button>
      </p>

      {error && (
        <p style={{ color: "red" }}>{error}</p>
      )}

      {image && (
        <div
          style={{
            position: "relative",
            width: "100%",
            maxWidth: "600px",
          }}
        >
          <img
            src={image}
            alt="Selected image"
            style={{
              display: "block",
              width: "100%",
            }}
          />

          {result && (
            <svg
              viewBox={`0 0 ${result.width} ${result.height}`}
              style={{
                position: "absolute",
                top: 0,
                left: 0,
                width: "100%",
                height: "100%",
                pointerEvents: "none",
              }}
            >
              {result.objects.map((object, index) => {
                const [x1, y1, x2, y2] = object.box;

                return (
                  <g key={index}>
                    <rect
                      x={x1}
                      y={y1}
                      width={x2 - x1}
                      height={y2 - y1}
                      fill="none"
                      stroke="lime"
                      strokeWidth="3"
                      vectorEffect="non-scaling-stroke"
                    />

                    <text
                      x={x1 + 3}
                      y={y1 + 20}
                      fill="lime"
                      stroke="black"
                      strokeWidth="3"
                      paintOrder="stroke"
                      fontSize="18"
                    >
                      {object.label}{" "}
                      {(object.confidence * 100).toFixed(1)}%
                    </text>
                  </g>
                );
              })}
            </svg>
          )}
        </div>
      )}

      {result && (
        <div>
          <h2>Detection Results</h2>

          <p>Filename: {result.filename}</p>

          <p>
            Dimensions: {result.width} × {result.height}
          </p>

          {result.objects.length === 0 ? (
            <p>No objects detected.</p>
          ) : (
            <ul>
              {result.objects.map((object, index) => (
                <li key={index}>
                  {object.label} —{" "}
                  {(object.confidence * 100).toFixed(1)}%
                </li>
              ))}
            </ul>
          )}

          <button onClick={downloadResult}>
            Download Result
          </button>
        </div>
      )}
    </div>
  );
}

export default App;