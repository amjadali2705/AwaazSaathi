package handlers

import (
	"database/sql"
	"net/http"
	"strings"
	"time"

	"github.com/gin-gonic/gin"
)

type TransactionRequest struct {
	Type        string `json:"type" binding:"required"`
	Amount      int64  `json:"amount" binding:"required,gt=0"`
	Description string `json:"description"`
}

type Transaction struct {
	ID          int64  `json:"id"`
	Type        string `json:"type"`
	Amount      int64  `json:"amount"`
	Description string `json:"description"`
	CreatedAt   string `json:"created_at"`
}

type TransactionHandler struct {
	DB *sql.DB
}

func NewTransactionHandler(db *sql.DB) *TransactionHandler {
	return &TransactionHandler{DB: db}
}

// CreateTransaction records a sale or purchase.
func (h *TransactionHandler) CreateTransaction(c *gin.Context) {
	var req TransactionRequest

	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{
			"status":  "error",
			"message": "Invalid transaction details",
		})
		return
	}

	req.Type = strings.ToLower(strings.TrimSpace(req.Type))

	if req.Type != "sale" && req.Type != "purchase" {
		c.JSON(http.StatusBadRequest, gin.H{
			"status":  "error",
			"message": "Type must be sale or purchase",
		})
		return
	}

	req.Description = strings.TrimSpace(req.Description)

	amountPaise := req.Amount * 100

	result, err := h.DB.Exec(`
		INSERT INTO transactions (type, amount_paise, description)
		VALUES (?, ?, ?)
	`, req.Type, amountPaise, req.Description)

	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{
			"status":  "error",
			"message": "Failed to save transaction",
		})
		return
	}

	id, err := result.LastInsertId()
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{
			"status":  "error",
			"message": "Failed to retrieve transaction ID",
		})
		return
	}

	c.JSON(http.StatusCreated, gin.H{
		"status":  "success",
		"message": "Transaction recorded successfully",
		"data": Transaction{
			ID:          id,
			Type:        req.Type,
			Amount:      req.Amount,
			Description: req.Description,
		},
	})
}

// GetTransactions retrieves all transactions.
func (h *TransactionHandler) GetTransactions(c *gin.Context) {
	rows, err := h.DB.Query(`
		SELECT id, type, amount_paise, description, created_at
		FROM transactions
		ORDER BY id DESC
	`)

	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{
			"status":  "error",
			"message": "Failed to retrieve transactions",
		})
		return
	}
	defer rows.Close()

	transactions := make([]Transaction, 0)

	for rows.Next() {
		var tx Transaction
		var amountPaise int64

		if err := rows.Scan(
			&tx.ID,
			&tx.Type,
			&amountPaise,
			&tx.Description,
			&tx.CreatedAt,
		); err != nil {
			c.JSON(http.StatusInternalServerError, gin.H{
				"status":  "error",
				"message": "Failed to read transactions",
			})
			return
		}

		tx.Amount = amountPaise / 100
		transactions = append(transactions, tx)
	}

	if err := rows.Err(); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{
			"status":  "error",
			"message": "Failed to read transactions",
		})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"status": "success",
		"data":   transactions,
	})
}

type DailyReport struct {
	Date              string `json:"date"`
	TotalSales        int64  `json:"total_sales"`
	TotalPurchases    int64  `json:"total_purchases"`
	TotalTransactions int64  `json:"total_transactions"`
	NetAmount         int64  `json:"net_amount"`
}

func (h *TransactionHandler) GetDailyReport(c *gin.Context) {
	// Use Indian Standard Time for the daily report.
	location, err := time.LoadLocation("Asia/Kolkata")
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{
			"status":  "error",
			"message": "Failed to load timezone",
		})
		return
	}

	now := time.Now().In(location)
	startOfDay := time.Date(
		now.Year(), now.Month(), now.Day(),
		0, 0, 0, 0, location,
	)
	endOfDay := startOfDay.AddDate(0, 0, 1)

	// SQLite stores CURRENT_TIMESTAMP in UTC.
	startUTC := startOfDay.UTC().Format("2006-01-02 15:04:05")
	endUTC := endOfDay.UTC().Format("2006-01-02 15:04:05")

	var report DailyReport

	report.Date = now.Format("2006-01-02")

	err = h.DB.QueryRow(`
		SELECT
			COALESCE(SUM(CASE
				WHEN type = 'sale' THEN amount_paise
				ELSE 0
			END), 0),
			COALESCE(SUM(CASE
				WHEN type = 'purchase' THEN amount_paise
				ELSE 0
			END), 0),
			COUNT(*)
		FROM transactions
		WHERE created_at >= ? AND created_at < ?
	`, startUTC, endUTC).Scan(
		&report.TotalSales,
		&report.TotalPurchases,
		&report.TotalTransactions,
	)

	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{
			"status":  "error",
			"message": "Failed to generate daily report",
		})
		return
	}

	// Convert paise into whole rupees for the API response.
	report.TotalSales /= 100
	report.TotalPurchases /= 100
	report.NetAmount = report.TotalSales - report.TotalPurchases

	c.JSON(http.StatusOK, gin.H{
		"status":  "success",
		"message": "Daily report generated successfully",
		"data":    report,
	})
}

type OverallReport struct {
	TotalSales        int64 `json:"total_sales"`
	TotalPurchases    int64 `json:"total_purchases"`
	TotalTransactions int64 `json:"total_transactions"`
	NetAmount         int64 `json:"net_amount"`
}

// GetOverallReport retrieves business totals across all recorded transactions.
func (h *TransactionHandler) GetOverallReport(c *gin.Context) {
	var report OverallReport

	err := h.DB.QueryRow(`
		SELECT
			COALESCE(SUM(CASE
				WHEN type = 'sale' THEN amount_paise
				ELSE 0
			END), 0),
			COALESCE(SUM(CASE
				WHEN type = 'purchase' THEN amount_paise
				ELSE 0
			END), 0),
			COUNT(*)
		FROM transactions
	`).Scan(
		&report.TotalSales,
		&report.TotalPurchases,
		&report.TotalTransactions,
	)

	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{
			"status":  "error",
			"message": "Failed to generate overall report",
		})
		return
	}

	// Convert paise into whole rupees.
	report.TotalSales /= 100
	report.TotalPurchases /= 100
	report.NetAmount = report.TotalSales - report.TotalPurchases

	c.JSON(http.StatusOK, gin.H{
		"status":  "success",
		"message": "Overall business report generated successfully",
		"data":    report,
	})
}
