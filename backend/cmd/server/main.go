package main

import (
	"log"
	"net/http"

	"awaazsaathi/backend/internal/database"
	"awaazsaathi/backend/internal/handlers"

	"github.com/gin-gonic/gin"
)

func main() {
	// Initialize SQLite database.
	db, err := database.InitDB()
	if err != nil {
		log.Fatal("Failed to initialize database:", err)
	}
	defer db.Close()

	router := gin.Default()
	router.Use(func(c *gin.Context) {
		c.Writer.Header().Set("Access-Control-Allow-Origin", "http://localhost:5173")
		c.Writer.Header().Set("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
		c.Writer.Header().Set("Access-Control-Allow-Headers", "Content-Type")

		if c.Request.Method == http.MethodOptions {
			c.AbortWithStatus(http.StatusNoContent)
			return
		}

		c.Next()
	})

	// Health check API.
	router.GET("/health", func(c *gin.Context) {
		c.JSON(http.StatusOK, gin.H{
			"status":  "success",
			"message": "AwaazSaathi backend is running!",
		})
	})

	transactionHandler := handlers.NewTransactionHandler(db)

	api := router.Group("/api")
	{
		api.POST("/transactions", transactionHandler.CreateTransaction)
		api.GET("/transactions", transactionHandler.GetTransactions)
		api.GET("/reports/daily", transactionHandler.GetDailyReport)
		api.GET("/reports/overall", transactionHandler.GetOverallReport)
	}

	log.Println("Starting AwaazSaathi backend on :8080")

	if err := router.Run(":8080"); err != nil {
		log.Fatal(err)
	}
}
