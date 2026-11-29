import { useEffect, useState } from "react";
import "./App.css";

const API_URL = "/api";

function App() {
  const [transactions, setTransactions] = useState([]);
  const [report, setReport] = useState(null);
  const [overallReport, setOverallReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const [type, setType] = useState("sale");
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");

  const [language, setLanguage] = useState("hi-IN");
  const [transcript, setTranscript] = useState("");
  const [listening, setListening] = useState(false);
  const [voiceMessage, setVoiceMessage] = useState("");

  const [pendingTransaction, setPendingTransaction] = useState(null);

  async function loadDashboard() {
    try {
      setLoading(true);
      setError("");

      const [transactionsResponse, reportResponse, overallResponse] =
        await Promise.all([
          fetch(`${API_URL}/transactions`),
          fetch(`${API_URL}/reports/daily`),
          fetch(`${API_URL}/reports/overall`),
        ]);

      if (
        !transactionsResponse.ok ||
        !reportResponse.ok ||
        !overallResponse.ok
      ) {
        throw new Error("Unable to load dashboard data.");
      }

      const transactionsResult = await transactionsResponse.json();
      const reportResult = await reportResponse.json();
      const overallResult = await overallResponse.json();

      setTransactions(transactionsResult.data || []);
      setReport(reportResult.data || reportResult);
      setOverallReport(overallResult.data || overallResult);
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

  const overallSales = overallReport?.total_sales || 0;
  const overallPurchases = overallReport?.total_purchases || 0;
  const overallNetAmount = overallReport?.net_amount || 0;
  const overallTransactions = overallReport?.total_transactions || 0;

  const SpeechRecognition =
    window.SpeechRecognition || window.webkitSpeechRecognition;

  const voiceSupported = Boolean(SpeechRecognition);

  function parseVoiceCommand(text) {
    const normalized = text.toLowerCase().replace(/,/g, "").trim();

    // Extract amount
    const amountMatch = normalized.match(/\d[\d,]*/);

    if (!amountMatch) {
      return {
        error: "Amount not detected. Please say an amount like 2000 rupees.",
      };
    }

    const amount = Number(amountMatch[0]);

    if (!Number.isSafeInteger(amount) || amount <= 0) {
      return { error: "Please provide a valid amount." };
    }

    // Sale keywords, including common speech recognition mistakes
    const saleKeywords = [
      "sale",
      "sales",
      "bikri",
      "बिक्री",
      "बेचा",
      "बेची",
      "कमाई",
      "सील",
      "सेल",
    ];

    // Purchase keywords
    const purchaseKeywords = [
      "purchase",
      "purchases",
      "kharida",
      "खरीदा",
      "खरीद",
      "खरीदी",
      "maal",
      "माल",
    ];

    const isSale = saleKeywords.some((word) => normalized.includes(word));

    const isPurchase = purchaseKeywords.some((word) =>
      normalized.includes(word),
    );

    if (isSale === isPurchase) {
      return {
        error: "Sale or purchase not identified. Please try again.",
      };
    }

    return {
      type: isSale ? "sale" : "purchase",
      amount,
      description: text,
    };
  }

  function startListening() {
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setVoiceMessage("Speech recognition is not supported.");
      return;
    }

    const recognition = new SpeechRecognition();

    recognition.lang = language;
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => {
      setListening(true);
      setTranscript("");
      setVoiceMessage(
        language === "hi-IN"
          ? "सुन रहा हूँ... अब बोलिए।"
          : "Listening... Speak now.",
      );
    };

    recognition.onresult = (event) => {
      const spokenText = event.results[0][0].transcript;

      setTranscript(spokenText);

      const parsed = parseVoiceCommand(spokenText);

      if (parsed.error) {
        setPendingTransaction(null);
        setVoiceMessage(parsed.error);
        return;
      }

      setPendingTransaction(parsed);

      setVoiceMessage(
        language === "hi-IN"
          ? "कृपया अपनी जानकारी की पुष्टि करें।"
          : "Please confirm your transaction.",
      );
    };

    recognition.onerror = (event) => {
      setVoiceMessage(`Voice error: ${event.error}`);
    };

    recognition.onend = () => {
      setListening(false);
    };

    recognition.start();
  }

  async function confirmVoiceTransaction() {
    if (!pendingTransaction) return;

    try {
      setSaving(true);
      setError("");

      const response = await fetch(`${API_URL}/transactions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(pendingTransaction),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Unable to save transaction.");
      }

      const savedTransaction = pendingTransaction;

      setPendingTransaction(null);
      setTranscript("");

      await loadDashboard();

      const message =
        language === "hi-IN"
          ? `आपकी ${savedTransaction.amount} रुपये की ${
              savedTransaction.type === "sale" ? "बिक्री" : "खरीद"
            } दर्ज हो गई है।`
          : `Your ${savedTransaction.amount} rupee ${
              savedTransaction.type
            } has been recorded successfully.`;

      setVoiceMessage(message);

      if ("speechSynthesis" in window) {
        window.speechSynthesis.cancel();

        const speech = new SpeechSynthesisUtterance(message);
        speech.lang = language;
        window.speechSynthesis.speak(speech);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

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

        <section className="overall-section">
          <div className="panel-heading">
            <div>
              <p className="eyebrow">YOUR BUSINESS PERFORMANCE</p>
              <h2>Overall Business Summary</h2>
              <p>Your totals across all recorded transactions.</p>
            </div>
          </div>

          <div className="summary-grid">
            <div className="summary-card sales-card">
              <span className="card-label">Total Sales</span>
              <h3>₹{overallSales.toLocaleString("en-IN")}</h3>
              <span className="card-icon">↗</span>
            </div>

            <div className="summary-card purchases-card">
              <span className="card-label">Total Purchases</span>
              <h3>₹{overallPurchases.toLocaleString("en-IN")}</h3>
              <span className="card-icon">↙</span>
            </div>

            <div className="summary-card net-card">
              <span className="card-label">Overall Net Amount</span>
              <h3>₹{overallNetAmount.toLocaleString("en-IN")}</h3>
              <span className="card-icon">₹</span>
            </div>

            <div className="summary-card">
              <span className="card-label">Total Transactions</span>
              <h3>{overallTransactions.toLocaleString("en-IN")}</h3>
              <span className="card-icon">#</span>
            </div>
          </div>
        </section>

        <section className="voice-section">
          <div className="voice-content">
            <div>
              <p className="eyebrow">VOICE-POWERED BUSINESS ASSISTANT</p>
              <h2>Just speak. We'll take care of the records.</h2>
              <p>अपनी भाषा में बोलिए और अपना हिसाब रखिए।</p>

              <select
                className="language-select"
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
              >
                <option value="hi-IN">हिंदी (Hindi)</option>
                <option value="en-IN">English</option>
              </select>
            </div>

            <button
              className={`mic-button ${listening ? "listening" : ""}`}
              type="button"
              onClick={startListening}
              disabled={listening}
            >
              {listening ? "🔴" : "🎙️"}
            </button>
          </div>

          <div className="voice-result">
            <p>{voiceMessage || "Tap the microphone and start speaking."}</p>

            {transcript && (
              <div className="transcript">
                <strong>You said:</strong>
                <p>{transcript}</p>
              </div>
            )}

            {/* Step 5: Transaction confirmation */}
            {pendingTransaction && (
              <div className="confirmation-card">
                <h3>Confirm Transaction</h3>

                <p>
                  Type:{" "}
                  <strong>
                    {pendingTransaction.type === "sale" ? "Sale" : "Purchase"}
                  </strong>
                </p>

                <p>
                  Amount:{" "}
                  <strong>
                    ₹{pendingTransaction.amount.toLocaleString("en-IN")}
                  </strong>
                </p>

                <p>Description: {pendingTransaction.description}</p>

                <div className="confirmation-actions">
                  <button
                    className="confirm-button"
                    onClick={confirmVoiceTransaction}
                    disabled={saving}
                  >
                    {saving ? "Saving..." : "✓ Confirm & Save"}
                  </button>

                  <button
                    className="cancel-button"
                    onClick={() => {
                      setPendingTransaction(null);
                      setVoiceMessage("Transaction cancelled.");
                    }}
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </div>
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
                      <span>{transaction.description || "No description"}</span>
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
                  className={
                    type === "sale" ? "type-button active" : "type-button"
                  }
                  onClick={() => setType("sale")}
                >
                  ↗ Sale
                </button>

                <button
                  type="button"
                  className={
                    type === "purchase" ? "type-button active" : "type-button"
                  }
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
