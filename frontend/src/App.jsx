
import { useEffect, useState } from "react";
import "./App.css";

const API_URL = "http://localhost:8080/api";

function App() {
  const [transactions, setTransactions] = useState([]);
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const [type, setType] = useState("sale");
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");

  async function loadDashboard() {
    try {
      setLoading(true);
      setError("");

      const [transactionsResponse, reportResponse] = await Promise.all([
        fetch(`${API_URL}/transactions`),
        fetch(`${API_URL}/reports/daily`),
      ]);

      if (!transactionsResponse.ok || !reportResponse.ok) {
        throw new Error("Unable to load dashboard data.");
      }

      const transactionsResult = await transactionsResponse.json();
      const reportResult = await reportResponse.json();

      setTransactions(transactionsResult.data || []);
      setReport(reportResult.data || reportResult);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadDashboard();
  }, []);

  async function handleSubmit(event) {
    event.preventDefault();

    if (!amount || Number(amount) <= 0 || !Number.isInteger(Number(amount))) {
      setError("Please enter a valid whole amount in rupees.");
      return;
    }

    try {
      setSaving(true);
      setError("");

      const response = await fetch(`${API_URL}/transactions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          type,
          amount: Number(amount),
          description,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Unable to save transaction.");
      }

      setAmount("");
      setDescription("");

      await loadDashboard();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  const sales = report?.total_sales || 0;
  const purchases = report?.total_purchases || 0;
  const netAmount = report?.net_amount || 0;

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <div className="brand-icon">आ</div>
          <div>
            <h1>AwaazSaathi</h1>
            <p>Your business, your voice.</p>
          </div>
        </div>

        <button className="refresh-button" onClick={loadDashboard}>
          ↻ Refresh
        </button>
      </header>

      <main className="dashboard">
        <section className="welcome">
          <div>
            <p className="eyebrow">YOUR BUSINESS OVERVIEW</p>
            <h2>Namaste! Welcome back 👋</h2>
            <p>Here's how your business is doing today.</p>
          </div>

          <div className="date">
            {new Date().toLocaleDateString("en-IN", {
              day: "numeric",
              month: "long",
              year: "numeric",
            })}
          </div>
        </section>

        {error && <div className="error-message">{error}</div>}

        <section className="summary-grid">
          <div className="summary-card sales-card">
            <span className="card-label">Today's Sales</span>
            <h3>₹{sales.toLocaleString("en-IN")}</h3>
            <span className="card-icon">↗</span>
          </div>

          <div className="summary-card purchases-card">
            <span className="card-label">Today's Purchases</span>
            <h3>₹{purchases.toLocaleString("en-IN")}</h3>
            <span className="card-icon">↙</span>
          </div>

          <div className="summary-card net-card">
            <span className="card-label">Net Amount</span>
            <h3>₹{netAmount.toLocaleString("en-IN")}</h3>
            <span className="card-icon">₹</span>
          </div>
        </section>

        <section className="voice-section">
          <div className="voice-content">
            <div>
              <p className="eyebrow">VOICE-POWERED BUSINESS ASSISTANT</p>
              <h2>Just speak. We'll take care of the records.</h2>
              <p>
                Record sales and purchases using your voice in your
                preferred language.
              </p>
            </div>

            <button
              className="mic-button"
              type="button"
              title="Voice recording will be enabled in the next step"
              disabled
            >
              🎙️
            </button>
          </div>
          <span className="coming-soon">VOICE ASSISTANT — COMING NEXT</span>
        </section>

        <section className="content-grid">
          <div className="panel transaction-panel">
            <div className="panel-heading">
              <div>
                <h2>Recent Transactions</h2>
                <p>Your latest business activity</p>
              </div>
            </div>

            {loading ? (
              <p className="empty-state">Loading transactions...</p>
            ) : transactions.length === 0 ? (
              <p className="empty-state">No transactions recorded yet.</p>
            ) : (
              <div className="transaction-list">
                {transactions.map((transaction) => (
                  <div className="transaction-item" key={transaction.id}>
                    <div className={`transaction-icon ${transaction.type}`}>
                      {transaction.type === "sale" ? "↗" : "↙"}
                    </div>

                    <div className="transaction-info">
                      <strong>
                        {transaction.type === "sale" ? "Sale" : "Purchase"}
                      </strong>
                      <span>
                        {transaction.description || "No description"}
                      </span>
                    </div>

                    <div className={`transaction-amount ${transaction.type}`}>
                      {transaction.type === "sale" ? "+" : "-"}₹
                      {Number(transaction.amount).toLocaleString("en-IN")}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="panel form-panel">
            <h2>Add Transaction</h2>
            <p>Enter a sale or purchase manually.</p>

            <form onSubmit={handleSubmit}>
              <label>Transaction Type</label>
              <div className="type-options">
                <button
                  type="button"
                  className={type === "sale" ? "type-button active" : "type-button"}
                  onClick={() => setType("sale")}
                >
                  ↗ Sale
                </button>

                <button
                  type="button"
                  className={type === "purchase" ? "type-button active" : "type-button"}
                  onClick={() => setType("purchase")}
                >
                  ↙ Purchase
                </button>
              </div>

              <label htmlFor="amount">Amount (₹)</label>
              <input
                id="amount"
                type="number"
                min="1"
                step="1"
                placeholder="Enter amount"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                required
              />

              <label htmlFor="description">Description</label>
              <input
                id="description"
                type="text"
                placeholder="e.g. Daily shop sales"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />

              <button className="submit-button" type="submit" disabled={saving}>
                {saving ? "Saving..." : "Save Transaction"}
              </button>
            </form>
          </div>
        </section>
      </main>

      <footer>
        <p>Made with ❤️ for India's small businesses | AwaazSaathi</p>
      </footer>
    </div>
  );
}

export default App;
