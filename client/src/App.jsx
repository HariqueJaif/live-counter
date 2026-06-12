import { useEffect, useState } from "react";
import "./App.css";

const API_URL = `${import.meta.env.VITE_API_URL}/api/counter`;

function createVisitorId() {
  const savedVisitorId = localStorage.getItem("visitorId");

  if (savedVisitorId) {
    return savedVisitorId;
  }

  const newVisitorId =
    typeof crypto !== "undefined" && crypto.randomUUID
      ? crypto.randomUUID()
      : `visitor-${Date.now()}-${Math.random().toString(36).slice(2)}`;

  localStorage.setItem("visitorId", newVisitorId);

  return newVisitorId;
}

function App() {
  const [counterData, setCounterData] = useState({
    totalCount: 0,
    totalVisitors: 0,
    visitors: [],
  });

  const [visitorId] = useState(createVisitorId);
  const [loading, setLoading] = useState(true);
  const [incrementing, setIncrementing] = useState(false);
  const [error, setError] = useState("");

  const loadCounterData = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(API_URL);

      if (!response.ok) {
        throw new Error("Could not load counter data");
      }

      const data = await response.json();

      setCounterData(data);
    } catch (requestError) {
      setError(
        requestError.message ||
          "Failed to connect to the server. Make sure the backend is running."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const controller = new AbortController();

    fetch(API_URL, {
      signal: controller.signal,
    })
      .then((response) => {
        if (!response.ok) {
          throw new Error("Could not load counter data");
        }

        return response.json();
      })
      .then((data) => {
        setCounterData(data);
        setError("");
      })
      .catch((requestError) => {
        if (requestError.name !== "AbortError") {
          setError(
            requestError.message ||
              "Failed to connect to the server. Make sure the backend is running."
          );
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => {
      controller.abort();
    };
  }, []);

  const handleIncrement = async () => {
    try {
      setIncrementing(true);
      setError("");

      const response = await fetch(`${API_URL}/increment`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          visitorId,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to increase counter");
      }

      await loadCounterData();
    } catch (requestError) {
      setError(requestError.message || "Failed to increase counter");
    } finally {
      setIncrementing(false);
    }
  };

  const getCurrentVisitorCount = () => {
    const currentVisitor = counterData.visitors.find(
      (visitor) => visitor.visitorId === visitorId
    );

    return currentVisitor?.count || 0;
  };

  const formatDate = (date) => {
    return new Intl.DateTimeFormat("en-BD", {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(date));
  };

  return (
    <main className="app">
      <section className="counter-card">
        <p className="eyebrow">Live MongoDB Counter</p>

        <h1>Click Counter</h1>

        <p className="description">
          Every click increases the global counter and saves anonymous visitor
          history in MongoDB.
        </p>

        {loading ? (
          <div className="loading">Loading counter...</div>
        ) : (
          <>
            <div className="count-box">
              <span>Total Count</span>
              <strong>{counterData.totalCount}</strong>
            </div>

            <button
              type="button"
              className="count-button"
              onClick={handleIncrement}
              disabled={incrementing}
            >
              {incrementing ? "Saving..." : "Count +1"}
            </button>

            <div className="summary">
              <div>
                <span>Your clicks</span>
                <strong>{getCurrentVisitorCount()}</strong>
              </div>

              <div>
                <span>Total visitors</span>
                <strong>{counterData.totalVisitors}</strong>
              </div>
            </div>
          </>
        )}

        {error && <p className="error-message">{error}</p>}
      </section>

      <section className="history-card">
        <div className="history-heading">
          <div>
            <p className="eyebrow">Database Records</p>
            <h2>Visitor History</h2>
          </div>

          <button
            type="button"
            className="refresh-button"
            onClick={loadCounterData}
            disabled={loading}
          >
            {loading ? "Loading..." : "Refresh"}
          </button>
        </div>

        {!loading && counterData.visitors.length === 0 ? (
          <p className="empty-message">
            No clicks yet. Press the button to create the first record.
          </p>
        ) : (
          <div className="history-list">
            {counterData.visitors.map((visitor, index) => (
              <article className="history-item" key={visitor._id}>
                <div className="visitor-info">
                  <span className="visitor-number">Visitor {index + 1}</span>

                  <code>
                    {visitor.visitorId === visitorId
                      ? "This browser"
                      : `${visitor.visitorId.slice(0, 12)}...`}
                  </code>
                </div>

                <div className="visitor-stats">
                  <strong>{visitor.count} clicks</strong>

                  <span>
                    Last click:{" "}
                    {visitor.updatedAt
                      ? formatDate(visitor.updatedAt)
                      : "Not available"}
                  </span>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}

export default App;